import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PREFERENCE_TAGS, type PreferenceCategory } from '../lib/types'
import type { Site } from '../lib/types'

interface PreferenceTagProps {
  site: Site
  onConfirm: (tags: string[]) => void
  onCancel: () => void
}

export function PreferenceTag({ site, onConfirm, onCancel }: PreferenceTagProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set())

  function toggle(tag: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(tag)) {
        next.delete(tag)
      } else if (next.size < 5) {
        next.add(tag)
      }
      return next
    })
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-bg-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) onCancel()
        }}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="bg-bg-elevated border-t border-border rounded-t-3xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6"
        >
          {/* Handle */}
          <div className="flex justify-center mb-4">
            <div className="w-10 h-1 rounded-full bg-border" />
          </div>

          <h3 className="text-lg font-semibold mb-1">
            What did you like about{' '}
            <span className="text-accent">{site.name}</span>?
          </h3>
          <p className="text-text-muted text-sm mb-6">
            Pick 1–5 tags ({selected.size}/5 selected)
          </p>

          <div className="space-y-5">
            {(Object.entries(PREFERENCE_TAGS) as [PreferenceCategory, readonly string[]][]).map(
              ([category, tags]) => (
                <div key={category}>
                  <h4 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2">
                    {category}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => {
                      const isSelected = selected.has(tag)
                      return (
                        <button
                          key={tag}
                          onClick={() => toggle(tag)}
                          className={`text-sm px-3 py-1.5 rounded-full border transition-all ${
                            isSelected
                              ? 'bg-accent text-white border-accent'
                              : 'bg-bg-card border-border text-text-secondary hover:border-text-muted'
                          } ${
                            !isSelected && selected.size >= 5
                              ? 'opacity-40 cursor-not-allowed'
                              : 'cursor-pointer'
                          }`}
                          disabled={!isSelected && selected.size >= 5}
                        >
                          {tag}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="flex gap-3 mt-6 sticky bottom-0 bg-bg-elevated pt-4 pb-2">
            <button
              onClick={onCancel}
              className="flex-1 py-3 rounded-xl border border-border text-text-secondary hover:bg-bg-card transition-colors cursor-pointer"
            >
              Skip Tags
            </button>
            <button
              onClick={() => onConfirm(Array.from(selected))}
              disabled={selected.size === 0}
              className="flex-1 py-3 rounded-xl bg-accent text-white font-medium hover:bg-accent-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Confirm ({selected.size})
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
