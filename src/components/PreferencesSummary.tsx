import { useMemo } from 'react'
import { motion } from 'framer-motion'
import type { LikedSite, NicheKey } from '../lib/types'
import sitesData from '../data/sites.json'

interface PreferencesSummaryProps {
  niche: NicheKey
  likedSites: LikedSite[]
  onGenerate: () => void
  onBack: () => void
}

function detectPattern(tagCounts: [string, number][]): string {
  const top = tagCounts.slice(0, 5).map(([t]) => t.toLowerCase())

  const vibes: string[] = []
  const elements: string[] = []

  for (const tag of top) {
    if (
      tag.includes('minimalist') ||
      tag.includes('bold') ||
      tag.includes('premium') ||
      tag.includes('playful') ||
      tag.includes('technical')
    ) {
      vibes.push(tag)
    } else {
      elements.push(tag)
    }
  }

  const vibeStr = vibes.length > 0 ? vibes.slice(0, 2).join(' and ') : 'clean'
  const elemStr =
    elements.length > 0
      ? elements.slice(0, 2).join(' and ')
      : 'strong conversion elements'

  return `You gravitate toward ${vibeStr} layouts with ${elemStr}`
}

export function PreferencesSummary({
  niche,
  likedSites,
  onGenerate,
  onBack,
}: PreferencesSummaryProps) {
  const nicheData = sitesData.niches[niche]

  const { tagCounts, pattern, siteNames } = useMemo(() => {
    const counts = new Map<string, number>()
    const names: string[] = []

    for (const liked of likedSites) {
      const site = nicheData.sites.find((s) => s.id === liked.siteId)
      if (site) names.push(site.name)
      for (const tag of liked.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      }
    }

    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
    return {
      tagCounts: sorted,
      pattern: detectPattern(sorted),
      siteNames: names,
    }
  }, [likedSites, nicheData.sites])

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <h2 className="text-3xl font-bold text-center mb-2">
          Your Design DNA
        </h2>
        <p className="text-text-secondary text-center mb-8">
          Here's what we learned from your swipes
        </p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-bg-card border border-border rounded-2xl p-5 text-center">
            <div className="text-3xl font-bold text-accent">
              {likedSites.length}
            </div>
            <div className="text-text-muted text-sm mt-1">Sites Liked</div>
          </div>
          <div className="bg-bg-card border border-border rounded-2xl p-5 text-center">
            <div className="text-3xl font-bold text-accent">
              {tagCounts.length}
            </div>
            <div className="text-text-muted text-sm mt-1">Unique Tags</div>
          </div>
        </div>

        {/* Liked sites */}
        <div className="bg-bg-card border border-border rounded-2xl p-5 mb-4">
          <h4 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">
            Sites You Liked
          </h4>
          <div className="flex flex-wrap gap-2">
            {siteNames.map((name) => (
              <span
                key={name}
                className="text-sm px-3 py-1 rounded-full bg-bg-elevated border border-border text-text-primary"
              >
                {name}
              </span>
            ))}
          </div>
        </div>

        {/* Top tags */}
        {tagCounts.length > 0 && (
          <div className="bg-bg-card border border-border rounded-2xl p-5 mb-4">
            <h4 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">
              Top Preferences
            </h4>
            <div className="space-y-2">
              {tagCounts.slice(0, 6).map(([tag, count]) => (
                <div key={tag} className="flex items-center justify-between">
                  <span className="text-sm text-text-primary">{tag}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-1.5 bg-bg-elevated rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full"
                        style={{
                          width: `${(count / tagCounts[0][1]) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs text-text-muted w-4 text-right">
                      {count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pattern */}
        <div className="bg-accent-muted border border-accent/20 rounded-2xl p-5 mb-8">
          <h4 className="text-xs font-medium text-accent uppercase tracking-wider mb-2">
            Detected Pattern
          </h4>
          <p className="text-text-primary text-sm leading-relaxed italic">
            "{pattern}"
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onBack}
            className="flex-1 py-3 rounded-xl border border-border text-text-secondary hover:bg-bg-card transition-colors cursor-pointer"
          >
            ← Back
          </button>
          <button
            onClick={onGenerate}
            className="flex-2 py-3 px-6 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
          >
            Generate My Pages ✨
          </button>
        </div>
      </motion.div>
    </div>
  )
}
