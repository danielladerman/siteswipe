import { useState, useCallback, useEffect } from 'react'
import type { NicheKey, LikedSite, AppStep } from '../lib/types'

const STORAGE_KEY = 'siteswipe-state'

interface SwipeState {
  niche: NicheKey | null
  likedSites: LikedSite[]
  dislikedIds: string[]
  currentIndex: number
  step: AppStep
}

const defaultState: SwipeState = {
  niche: null,
  likedSites: [],
  dislikedIds: [],
  currentIndex: 0,
  step: 'niche',
}

function loadState(): SwipeState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return { ...defaultState, ...JSON.parse(stored) }
  } catch {
    // ignore
  }
  return defaultState
}

function saveState(state: SwipeState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function useSwipeState() {
  const [state, setState] = useState<SwipeState>(loadState)

  useEffect(() => {
    saveState(state)
  }, [state])

  const selectNiche = useCallback((niche: NicheKey) => {
    setState((prev) => ({ ...prev, niche, step: 'swipe' }))
  }, [])

  const likeSite = useCallback((siteId: string, tags: string[]) => {
    setState((prev) => ({
      ...prev,
      likedSites: [
        ...prev.likedSites,
        { siteId, tags, timestamp: Date.now() },
      ],
      currentIndex: prev.currentIndex + 1,
    }))
  }, [])

  const dislikeSite = useCallback((siteId: string) => {
    setState((prev) => ({
      ...prev,
      dislikedIds: [...prev.dislikedIds, siteId],
      currentIndex: prev.currentIndex + 1,
    }))
  }, [])

  const skipSite = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex + 1,
    }))
  }, [])

  const setStep = useCallback((step: AppStep) => {
    setState((prev) => ({ ...prev, step }))
  }, [])

  const reset = useCallback(() => {
    setState(defaultState)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  return {
    ...state,
    selectNiche,
    likeSite,
    dislikeSite,
    skipSite,
    setStep,
    reset,
  }
}
