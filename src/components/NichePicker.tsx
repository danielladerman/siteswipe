import { motion } from 'framer-motion'
import type { NicheKey } from '../lib/types'
import sitesData from '../data/sites.json'

interface NichePickerProps {
  onSelect: (niche: NicheKey) => void
}

const nicheKeys: NicheKey[] = ['coaching', 'ecommerce', 'saas']

export function NichePicker({ onSelect }: NichePickerProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">
          What's your niche?
        </h1>
        <p className="text-text-secondary text-lg max-w-md mx-auto">
          We'll show you the best-performing landing pages in your space.
          Swipe through and tag what you like.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 w-full max-w-3xl">
        {nicheKeys.map((key, i) => {
          const niche = sitesData.niches[key]
          return (
            <motion.button
              key={key}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + i * 0.1 }}
              whileHover={{ scale: 1.03, y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(key)}
              className="group relative bg-bg-card border border-border rounded-2xl p-8 text-left cursor-pointer transition-colors hover:border-accent hover:bg-bg-elevated"
            >
              <div className="text-4xl mb-4">{niche.icon}</div>
              <h3 className="text-xl font-semibold mb-2 group-hover:text-accent-hover transition-colors">
                {niche.label}
              </h3>
              <p className="text-text-secondary text-sm leading-relaxed">
                {niche.description}
              </p>
              <div className="absolute inset-0 rounded-2xl bg-accent/0 group-hover:bg-accent/5 transition-colors pointer-events-none" />
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
