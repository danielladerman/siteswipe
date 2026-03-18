import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import type { Site } from '../lib/types'

interface SwipeCardProps {
  site: Site
  onSwipe: (direction: 'left' | 'right' | 'up') => void
  isTop: boolean
  buttonSwipeDir?: 'left' | 'right' | 'up' | null
}

const EXIT_ANIMATIONS = {
  left: { x: -400, rotate: -20, opacity: 0 },
  right: { x: 400, rotate: 20, opacity: 0 },
  up: { y: -400, opacity: 0 },
}

export function SwipeCard({ site, onSwipe, isTop, buttonSwipeDir }: SwipeCardProps) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-15, 15])
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0.5, 1, 1, 1, 0.5])

  // Overlay indicators
  const likeOpacity = useTransform(x, [0, 100], [0, 1])
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0])
  const skipOpacity = useTransform(y, [-100, 0], [1, 0])

  function handleDragEnd(_: unknown, info: PanInfo) {
    const threshold = 100
    const velocityThreshold = 500

    if (info.offset.x > threshold || info.velocity.x > velocityThreshold) {
      onSwipe('right')
    } else if (info.offset.x < -threshold || info.velocity.x < -velocityThreshold) {
      onSwipe('left')
    } else if (info.offset.y < -threshold || info.velocity.y < -velocityThreshold) {
      onSwipe('up')
    }
  }

  const [gradFrom, gradTo] = site.screenshotPlaceholder.gradient

  // Determine exit animation
  const exitAnim = buttonSwipeDir
    ? EXIT_ANIMATIONS[buttonSwipeDir]
    : { x: 300, opacity: 0 }

  // If button triggered, animate immediately
  const animateProps = buttonSwipeDir
    ? EXIT_ANIMATIONS[buttonSwipeDir]
    : { scale: isTop ? 1 : 0.95, opacity: isTop ? 1 : 0.7 }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
      style={
        buttonSwipeDir
          ? { zIndex: isTop ? 10 : 0 }
          : { x, y, rotate, opacity, zIndex: isTop ? 10 : 0 }
      }
      drag={isTop && !buttonSwipeDir}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      initial={{ scale: isTop ? 1 : 0.95, opacity: isTop ? 1 : 0.7 }}
      animate={animateProps}
      exit={{ ...exitAnim, transition: { duration: 0.3 } }}
      transition={{ duration: 0.3 }}
    >
      <div className="bg-bg-card border border-border rounded-2xl overflow-hidden h-full flex flex-col shadow-xl">
        {/* Screenshot placeholder */}
        <div
          className="relative flex-1 min-h-[300px] md:min-h-[400px] flex flex-col items-center justify-center p-6"
          style={{
            background: `linear-gradient(135deg, ${gradFrom}, ${gradTo})`,
            color: site.screenshotPlaceholder.textColor,
          }}
        >
          {/* Swipe indicators */}
          <motion.div
            className="absolute top-6 right-6 bg-success text-white text-xl font-bold px-4 py-2 rounded-xl border-2 border-success rotate-[-12deg]"
            style={{ opacity: buttonSwipeDir === 'right' ? 1 : likeOpacity }}
          >
            LIKE
          </motion.div>
          <motion.div
            className="absolute top-6 left-6 bg-danger text-white text-xl font-bold px-4 py-2 rounded-xl border-2 border-danger rotate-[12deg]"
            style={{ opacity: buttonSwipeDir === 'left' ? 1 : nopeOpacity }}
          >
            NOPE
          </motion.div>
          <motion.div
            className="absolute top-6 left-1/2 -translate-x-1/2 bg-text-muted text-white text-xl font-bold px-4 py-2 rounded-xl border-2 border-text-muted"
            style={{ opacity: buttonSwipeDir === 'up' ? 1 : skipOpacity }}
          >
            SKIP
          </motion.div>

          <div className="text-center">
            <div className="text-3xl md:text-4xl font-bold font-display mb-2">
              {site.name}
            </div>
            <div className="text-sm opacity-70 mb-6">{site.url}</div>
            <div className="flex flex-wrap justify-center gap-2 max-w-sm">
              {site.characteristics.slice(0, 3).map((c) => (
                <span
                  key={c}
                  className="text-xs px-3 py-1 rounded-full bg-black/20 backdrop-blur-sm"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Info bar */}
        <div className="p-4 border-t border-border">
          <p className="text-text-secondary text-sm leading-relaxed">
            {site.whyNotable}
          </p>
        </div>
      </div>
    </motion.div>
  )
}
