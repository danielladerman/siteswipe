import { useCallback, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { NichePicker } from './components/NichePicker'
import { SwipeDeck } from './components/SwipeDeck'
import { PreferencesSummary } from './components/PreferencesSummary'
import { GeneratedResults } from './components/GeneratedResults'
import { useSwipeState } from './hooks/useSwipeState'
import { useGenerate } from './hooks/useGenerate'
import type { NicheKey } from './lib/types'
import sitesData from './data/sites.json'

const STEPS = ['niche', 'swipe', 'summary', 'generating', 'results'] as const
const STEP_LABELS = ['Niche', 'Swipe', 'Review', 'Generate', 'Results']

function ProgressBar({ step }: { step: string }) {
  const idx = STEPS.indexOf(step as (typeof STEPS)[number])
  return (
    <div className="flex items-center justify-center gap-2 py-4">
      {STEPS.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              i <= idx ? 'bg-accent w-3 h-3' : 'bg-border'
            }`}
          />
          <span
            className={`text-xs hidden sm:inline transition-colors ${
              i <= idx ? 'text-text-primary' : 'text-text-muted'
            }`}
          >
            {STEP_LABELS[i]}
          </span>
          {i < STEPS.length - 1 && (
            <div
              className={`w-6 h-px transition-colors ${
                i < idx ? 'bg-accent' : 'bg-border'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}

function LoadingState({ phase }: { phase: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full mb-6"
      />
      <motion.p
        key={phase}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-text-secondary text-lg"
      >
        {phase}
      </motion.p>
    </div>
  )
}

export default function App() {
  const swipe = useSwipeState()
  const gen = useGenerate()

  const sites = swipe.niche ? sitesData.niches[swipe.niche].sites : []

  const handleGenerate = useCallback(() => {
    if (!swipe.niche) return
    swipe.setStep('generating')
    gen.generate(swipe.niche, swipe.likedSites, sites)
  }, [swipe, gen, sites])

  // Sync generation completion to step
  useEffect(() => {
    if (gen.status === 'success' && swipe.step === 'generating') {
      swipe.setStep('results')
    }
  }, [gen.status, swipe.step, swipe.setStep])

  const handleReset = useCallback(() => {
    swipe.reset()
    gen.reset()
  }, [swipe, gen])

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={handleReset}
            className="font-display font-bold text-lg tracking-tight cursor-pointer hover:text-accent transition-colors"
          >
            SiteSwipe
          </button>
          {swipe.step !== 'niche' && <ProgressBar step={swipe.step} />}
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          {swipe.step === 'niche' && (
            <motion.div
              key="niche"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <NichePicker onSelect={(n: NicheKey) => swipe.selectNiche(n)} />
            </motion.div>
          )}

          {swipe.step === 'swipe' && (
            <motion.div
              key="swipe"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <SwipeDeck
                sites={sites}
                currentIndex={swipe.currentIndex}
                onLike={swipe.likeSite}
                onDislike={swipe.dislikeSite}
                onSkip={swipe.skipSite}
                onComplete={() => swipe.setStep('summary')}
              />
            </motion.div>
          )}

          {swipe.step === 'summary' && swipe.niche && (
            <motion.div
              key="summary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <PreferencesSummary
                niche={swipe.niche}
                likedSites={swipe.likedSites}
                onGenerate={handleGenerate}
                onBack={() => swipe.setStep('swipe')}
              />
            </motion.div>
          )}

          {swipe.step === 'generating' && (
            <motion.div
              key="generating"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {gen.status === 'error' ? (
                <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
                  <div className="text-5xl mb-4">😔</div>
                  <h3 className="text-xl font-semibold mb-2">
                    Generation Failed
                  </h3>
                  <p className="text-text-secondary text-sm max-w-sm mb-6">
                    {gen.error}
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => swipe.setStep('summary')}
                      className="px-5 py-2 rounded-xl border border-border text-text-secondary hover:bg-bg-card transition-colors cursor-pointer"
                    >
                      ← Back
                    </button>
                    <button
                      onClick={handleGenerate}
                      className="px-5 py-2 rounded-xl bg-accent text-white hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : (
                <LoadingState phase={gen.phase} />
              )}
            </motion.div>
          )}

          {swipe.step === 'results' && gen.pages.length > 0 && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <GeneratedResults pages={gen.pages} onReset={handleReset} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
