import { motion } from 'framer-motion'
import { LivePreview } from './LivePreview'
import type { GeneratedPage } from '../lib/types'

interface GeneratedResultsProps {
  pages: GeneratedPage[]
  onReset: () => void
}

function downloadHtml(html: string, title: string) {
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${title.toLowerCase().replace(/\s+/g, '-')}.html`
  a.click()
  URL.revokeObjectURL(url)
}

function copyHtml(html: string) {
  navigator.clipboard.writeText(html)
}

function openInNewTab(html: string) {
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function GeneratedResults({ pages, onReset }: GeneratedResultsProps) {
  return (
    <div className="min-h-screen px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h2 className="text-3xl md:text-4xl font-bold mb-3">
          Your Landing Pages
        </h2>
        <p className="text-text-secondary max-w-md mx-auto">
          3 unique designs based on your preferences. Preview, copy, or download.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
        {pages.map((page, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.15 }}
            className="bg-bg-card border border-border rounded-2xl overflow-hidden flex flex-col"
          >
            {/* Title */}
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-lg">{page.title}</h3>
              <p className="text-text-muted text-sm mt-1">
                {page.description}
              </p>
            </div>

            {/* Preview */}
            <div className="bg-white">
              <LivePreview html={page.html} title={page.title} />
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-border flex gap-2">
              <button
                onClick={() => openInNewTab(page.html)}
                className="flex-1 py-2 text-sm rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors cursor-pointer"
              >
                View Full Page
              </button>
              <button
                onClick={() => copyHtml(page.html)}
                className="flex-1 py-2 text-sm rounded-lg border border-border text-text-secondary hover:bg-bg-elevated transition-colors cursor-pointer"
              >
                Copy HTML
              </button>
              <button
                onClick={() => downloadHtml(page.html, page.title)}
                className="flex-1 py-2 text-sm rounded-lg border border-border text-text-secondary hover:bg-bg-elevated transition-colors cursor-pointer"
              >
                Download
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="text-center mt-10">
        <button
          onClick={onReset}
          className="px-6 py-3 rounded-xl border border-border text-text-secondary hover:bg-bg-card transition-colors cursor-pointer"
        >
          ← Start Over
        </button>
      </div>
    </div>
  )
}
