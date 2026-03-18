import { useState, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SwipeCard } from './SwipeCard'
import { PreferenceTag } from './PreferenceTag'
import type { Site } from '../lib/types'

interface SwipeDeckProps {
  sites: Site[]
  currentIndex: number
  onLike: (siteId: string, tags: string[]) => void
  onDislike: (siteId: string) => void
  onSkip: () => void
  onComplete: () => void
}

export function SwipeDeck({
  sites,
  currentIndex,
  onLike,
  onDislike,
  onSkip,
  onComplete,
}: SwipeDeckProps) {
  const [pendingLike, setPendingLike] = useState<Site | null>(null)
  const [buttonSwipeDir, setButtonSwipeDir] = useState<'left' | 'right' | 'up' | null>(null)
  const processingRef = useRef(false)

  const currentSite = sites[currentIndex]
  const nextSite = sites[currentIndex + 1]

  const processSwipe = useCallback(
    (direction: 'left' | 'right' | 'up', site: Site) => {
      if (direction === 'right') {
        setPendingLike(site)
      } else if (direction === 'left') {
        onDislike(site.id)
      } else {
        onSkip()
      }
    },
    [onDislike, onSkip]
  )

  const handleDragSwipe = useCallback(
    (direction: 'left' | 'right' | 'up') => {
      if (!currentSite || processingRef.current) return
      processingRef.current = true
      processSwipe(direction, currentSite)
      setTimeout(() => { processingRef.current = false }, 100)
    },
    [currentSite, processSwipe]
  )

  const handleButtonSwipe = useCallback(
    (direction: 'left' | 'right' | 'up') => {
      if (!currentSite || processingRef.current) return
      processingRef.current = true
      setButtonSwipeDir(direction)
      // Let animation play, then process
      setTimeout(() => {
        processSwipe(direction, currentSite)
        setButtonSwipeDir(null)
        processingRef.current = false
      }, 300)
    },
    [currentSite, processSwipe]
  )

  const handleTagConfirm = useCallback(
    (tags: string[]) => {
      if (pendingLike) {
        onLike(pendingLike.id, tags)
        setPendingLike(null)
      }
    },
    [pendingLike, onLike]
  )

  const handleTagCancel = useCallback(() => {
    if (pendingLike) {
      onLike(pendingLike.id, [])
      setPendingLike(null)
    }
  }, [pendingLike, onLike])

  // Check if done
  if (currentIndex >= sites.length && !pendingLike) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center"
      >
        <div className="text-6xl mb-6">✨</div>
        <h2 className="text-2xl font-bold mb-3">All done swiping!</h2>
        <p className="text-text-secondary mb-8 max-w-sm">
          You've reviewed all the sites. Let's see what you liked and generate
          your custom landing pages.
        </p>
        <button
          onClick={onComplete}
          className="px-8 py-3 bg-accent text-white font-medium rounded-xl hover:bg-accent-hover transition-colors cursor-pointer"
        >
          Review My Preferences →
        </button>
      </motion.div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      {/* Counter */}
      <div className="text-text-muted text-sm mb-4">
        {Math.min(currentIndex + 1, sites.length)} / {sites.length}
      </div>

      {/* Card stack */}
      <div className="relative w-full max-w-sm h-[520px] md:h-[560px]">
        <AnimatePresence>
          {nextSite && (
            <SwipeCard
              key={nextSite.id}
              site={nextSite}
              onSwipe={() => {}}
              isTop={false}
            />
          )}
          {currentSite && !pendingLike && (
            <SwipeCard
              key={currentSite.id}
              site={currentSite}
              onSwipe={handleDragSwipe}
              isTop={true}
              buttonSwipeDir={buttonSwipeDir}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Button controls */}
      {currentSite && !pendingLike && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mt-6"
        >
          <button
            onClick={() => handleButtonSwipe('left')}
            className="w-14 h-14 rounded-full border-2 border-danger text-danger flex items-center justify-center text-2xl hover:bg-danger hover:text-white transition-all cursor-pointer"
            title="Dislike"
          >
            ✕
          </button>
          <button
            onClick={() => handleButtonSwipe('up')}
            className="w-10 h-10 rounded-full border-2 border-text-muted text-text-muted flex items-center justify-center text-lg hover:bg-text-muted hover:text-white transition-all cursor-pointer"
            title="Skip"
          >
            ↑
          </button>
          <button
            onClick={() => handleButtonSwipe('right')}
            className="w-14 h-14 rounded-full border-2 border-success text-success flex items-center justify-center text-2xl hover:bg-success hover:text-white transition-all cursor-pointer"
            title="Like"
          >
            ♥
          </button>
        </motion.div>
      )}

      {/* Preference tagging bottom sheet */}
      {pendingLike && (
        <PreferenceTag
          site={pendingLike}
          onConfirm={handleTagConfirm}
          onCancel={handleTagCancel}
        />
      )}
    </div>
  )
}
