import type { LikedSite, NicheKey, Site } from './types'

const NICHE_CONTEXT: Record<NicheKey, string> = {
  coaching:
    'coaching and consulting businesses. Landing pages in this space need to build personal authority, create emotional connection, and drive visitors to book high-ticket discovery calls. Social proof (testimonials, results, media logos) is critical. The tone should be aspirational but trustworthy.',
  ecommerce:
    'direct-to-consumer e-commerce brands. Landing pages here need stunning product photography (or placeholders), clear value propositions, trust signals (reviews, shipping info, guarantees), and frictionless paths to purchase. Brand storytelling and lifestyle imagery are key differentiators.',
  saas:
    'SaaS and technology products. Landing pages should clearly communicate the product\'s value proposition, show the product in action (screenshots, demos), include social proof (logos, testimonials, metrics), and drive signups or demo requests. Clean, modern design with clear information hierarchy is essential.',
}

export function buildPrompt(
  niche: NicheKey,
  likedSites: LikedSite[],
  sitesMap: Map<string, Site>
): string {
  // Aggregate tags with counts
  const tagCounts = new Map<string, number>()
  const siteDescriptions: string[] = []

  for (const liked of likedSites) {
    const site = sitesMap.get(liked.siteId)
    if (site) {
      siteDescriptions.push(
        `- A site with these characteristics: ${site.characteristics.join(', ')}. The user specifically liked: ${liked.tags.length > 0 ? liked.tags.join(', ') : 'the overall design'}.`
      )
    }
    for (const tag of liked.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
    }
  }

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([tag, count]) => `${tag} (selected ${count}x)`)

  return `You are an expert web designer and senior frontend developer who builds high-converting landing pages. You specialize in ${NICHE_CONTEXT[niche]}

## User Preferences

The user swiped through curated landing pages and tagged their preferences. Here's what they liked:

### Liked Sites (synthesize these patterns, do NOT copy any specific site):
${siteDescriptions.join('\n')}

### Most Selected Design Preferences (ranked by frequency):
${topTags.map((t, i) => `${i + 1}. ${t}`).join('\n')}

## Your Task

Create 3 DISTINCT landing page variations based on these preferences. Each should take a different approach:

1. **Conservative/Safe**: Clean, proven layout patterns. Optimized for conversion. Professional and trustworthy.
2. **Bold/Creative**: Pushes design boundaries. Eye-catching, memorable, possibly unconventional layouts or interactions.
3. **Balanced**: Merges the best of both — modern and creative yet grounded and conversion-focused.

## Requirements for each page

- Complete, self-contained HTML file with all CSS inline in a <style> tag
- Responsive design (mobile-first, looks great on all screen sizes)
- Load 1-2 Google Fonts via <link> tags
- Sections: hero, features/benefits, social proof, CTA, footer (minimum)
- Placeholder content appropriate for the ${niche === 'coaching' ? 'coaching/consulting' : niche === 'ecommerce' ? 'e-commerce/DTC' : 'SaaS/tech'} niche
- Use realistic placeholder text (not lorem ipsum)
- Clean, semantic HTML5
- Subtle CSS animations or transitions where appropriate
- No external CSS frameworks — write all styles from scratch
- Minimal inline JS only if needed (e.g., mobile menu toggle)
- Do NOT use any images — use CSS gradients, shapes, emojis, or SVG for visual elements

## Output Format

Return ONLY valid JSON (no markdown, no code fences, no explanation):

{"pages":[{"title":"string","description":"string","html":"string"},{"title":"string","description":"string","html":"string"},{"title":"string","description":"string","html":"string"}]}`
}
