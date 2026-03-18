import { useState, useCallback, useRef, useEffect } from 'react'
import type { GeneratedPage, LikedSite, NicheKey, Site } from '../lib/types'
import { buildPrompt } from '../lib/promptBuilder'

interface GenerateState {
  status: 'idle' | 'loading' | 'success' | 'error'
  pages: GeneratedPage[]
  error: string | null
  phase: string
}

const PHASES = [
  'Analyzing your preferences...',
  'Designing 3 unique approaches...',
  'Writing copy and code...',
  'Polishing the details...',
]

function stripCodeFences(text: string): string {
  text = text.trim()
  // Only strip if the entire response is wrapped in a single fence
  const match = text.match(/^```(?:json)?\s*\n([\s\S]*?)\n\s*```\s*$/)
  if (match) return match[1]
  return text
}

export function useGenerate() {
  const [state, setState] = useState<GenerateState>({
    status: 'idle',
    pages: [],
    error: null,
    phase: '',
  })

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  const generate = useCallback(
    async (niche: NicheKey, likedSites: LikedSite[], allSites: Site[]) => {
      setState({ status: 'loading', pages: [], error: null, phase: PHASES[0] })

      // Cycle through loading phases
      let phaseIndex = 0
      if (intervalRef.current) clearInterval(intervalRef.current)
      intervalRef.current = setInterval(() => {
        phaseIndex = Math.min(phaseIndex + 1, PHASES.length - 1)
        setState((prev) => ({ ...prev, phase: PHASES[phaseIndex] }))
      }, 4000)

      try {
        const sitesMap = new Map(allSites.map((s) => [s.id, s]))
        const prompt = buildPrompt(niche, likedSites, sitesMap)

        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 16000,
            messages: [{ role: 'user', content: prompt }],
          }),
        })

        if (!response.ok) {
          const errBody = await response.text()
          throw new Error(`API error (${response.status}): ${errBody}`)
        }

        const data = await response.json()

        // Extract text content from Claude's response
        let text = ''
        if (data.content) {
          for (const block of data.content) {
            if (block.type === 'text') {
              text += block.text
            }
          }
        }

        // Strip markdown code fences if present
        text = stripCodeFences(text)

        const parsed = JSON.parse(text)

        if (!parsed.pages || !Array.isArray(parsed.pages)) {
          throw new Error('Invalid response format — missing pages array')
        }

        if (intervalRef.current) clearInterval(intervalRef.current)
        intervalRef.current = null
        setState({
          status: 'success',
          pages: parsed.pages,
          error: null,
          phase: '',
        })
      } catch (err) {
        if (intervalRef.current) clearInterval(intervalRef.current)
        intervalRef.current = null
        setState({
          status: 'error',
          pages: [],
          error: err instanceof Error ? err.message : 'Unknown error',
          phase: '',
        })
      }
    },
    []
  )

  const reset = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = null
    setState({ status: 'idle', pages: [], error: null, phase: '' })
  }, [])

  return { ...state, generate, reset }
}
