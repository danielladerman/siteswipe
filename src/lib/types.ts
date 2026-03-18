export interface Site {
  id: string
  name: string
  url: string
  whyNotable: string
  screenshotPlaceholder: {
    gradient: [string, string]
    textColor: string
  }
  characteristics: string[]
}

export interface Niche {
  label: string
  description: string
  icon: string
  sites: Site[]
}

export interface SiteLibrary {
  niches: {
    coaching: Niche
    ecommerce: Niche
    saas: Niche
  }
}

export type NicheKey = keyof SiteLibrary['niches']

export interface LikedSite {
  siteId: string
  tags: string[]
  timestamp: number
}

export interface GeneratedPage {
  title: string
  description: string
  html: string
}

export type AppStep = 'niche' | 'swipe' | 'summary' | 'generating' | 'results'

export const PREFERENCE_TAGS = {
  'Layout & Structure': [
    'Hero section style',
    'Navigation style',
    'Content flow / page structure',
    'Footer design',
    'Card/grid layout',
  ],
  'Visual Style': [
    'Color palette',
    'Typography choices',
    'Whitespace / breathing room',
    'Dark/light theme',
    'Imagery style',
  ],
  'Conversion Elements': [
    'CTA placement & style',
    'Social proof presentation',
    'Pricing display',
    'Trust signals (logos, badges)',
    'Lead capture approach',
  ],
  'Vibe / Feel': [
    'Minimalist / clean',
    'Bold / high-energy',
    'Premium / luxury',
    'Playful / approachable',
    'Technical / data-driven',
  ],
} as const

export type PreferenceCategory = keyof typeof PREFERENCE_TAGS
