# Dynamic Niche Research & Screenshots — Design Spec

## Summary

Evolve SiteSwipe from 3 hardcoded niches to supporting any user-defined niche. When a user enters a custom niche, the system uses Claude's web search tool to find 10-12 competitor websites, then takes automated screenshots via Playwright. Results are cached to disk for fast repeat access.

## Decisions Made

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Niche input | Preset niches + custom free-text | Presets for quick start, custom for flexibility. Presets grow over time. |
| Competitor research | Claude API with web search tool | Single API key, single call does search + curation. No extra dependency. |
| Screenshots | Playwright headless chromium | Industry standard for automated screenshots. Runs server-side in Vite middleware. |
| Backend | Vite dev middleware (same process) | Single `npm run dev` command. No separate server. |
| UX during research | Two-phase progressive | Site list appears immediately, screenshots fill in one by one. |
| Caching | Disk-based, keyed by niche slug | Fast repeat access, builds library over time. 7-day TTL on research, permanent on screenshots. |

---

## Architecture

### New Dependencies

- `playwright` (core library, not `@playwright/test`)

### New Files

```
src/
  hooks/
    useResearch.ts           # Manages research + progressive screenshot loading
  lib/
    nicheSlug.ts             # Niche string → filesystem-safe slug
cache/                       # Gitignored — disk cache for research + screenshots
  [niche-slug].json          # Cached research results
  screenshots/
    [url-hash].png           # Cached site screenshots
```

### Modified Files

```
vite.config.ts               # Add /api/research and /api/screenshot endpoints
src/lib/types.ts             # Widen NicheKey to string, add screenshot field, ResearchState type
src/lib/promptBuilder.ts     # Support dynamic niche descriptions
src/components/NichePicker.tsx   # Add custom niche input UI, split callback types
src/components/SwipeCard.tsx     # Render screenshot image when available, add "Visit Site" link
src/hooks/useSwipeState.ts       # Widen niche type, add customSites storage
src/App.tsx                      # Add 'researching' step, branch sites derivation
.gitignore                       # Add cache/
```

---

## Type System Changes (Critical Path)

The existing type system treats `NicheKey` as a closed enum (`'coaching' | 'ecommerce' | 'saas'`). This must be opened to support custom niches. Here is the complete migration:

### `types.ts`

```typescript
// Preset niches remain typed for sites.json access
export type PresetNicheKey = 'coaching' | 'ecommerce' | 'saas'

// NicheKey is now a union — preset keys OR any custom string
export type NicheKey = PresetNicheKey | (string & {})

// Helper to check if a niche is preset
export function isPresetNiche(niche: NicheKey): niche is PresetNicheKey {
  return ['coaching', 'ecommerce', 'saas'].includes(niche)
}

// Add to Site interface
export interface Site {
  // ...existing fields...
  screenshot?: string  // base64 data URI, populated progressively
}

// New type for research state
export interface ResearchState {
  status: 'idle' | 'researching' | 'screenshotting' | 'done' | 'error'
  sites: Site[]
  progress: number  // 0 to sites.length as screenshots complete
  error: string | null
}

// AppStep gains 'researching'
export type AppStep = 'niche' | 'researching' | 'swipe' | 'summary' | 'generating' | 'results'
```

### `useSwipeState.ts`

- `niche` field type changes from `NicheKey | null` to `NicheKey | null` (which now includes strings)
- Add `customSites: Site[]` field to `SwipeState` — stores the researched sites for custom niches
- Add `setCustomSites(sites: Site[])` callback
- `selectNiche` changes to accept an optional step override: `selectNiche(niche: NicheKey, step?: AppStep)` — defaults to `'swipe'` for presets, but App.tsx passes `'researching'` for custom niches
- This eliminates the state ordering conflict — a single `setState` call sets both `niche` and `step` atomically
- localStorage persistence works unchanged — custom niche strings serialize/deserialize fine
- On hydration with a custom niche: `customSites` is also restored from localStorage, so the swipe deck resumes correctly

### `App.tsx`

Sites derivation changes from:
```typescript
const sites = swipe.niche ? sitesData.niches[swipe.niche].sites : []
```
To:
```typescript
const sites = swipe.niche
  ? isPresetNiche(swipe.niche)
    ? sitesData.niches[swipe.niche].sites
    : swipe.customSites
  : []
```

`STEPS` and `STEP_LABELS` updated:
```typescript
const STEPS = ['niche', 'researching', 'swipe', 'summary', 'generating', 'results'] as const
const STEP_LABELS = ['Niche', 'Research', 'Swipe', 'Review', 'Generate', 'Results']
```

ProgressBar: preset niches skip the `researching` step visually (hide that dot or jump past it).

Updated NichePicker JSX in App.tsx:
```tsx
<NichePicker
  onSelectPreset={(n) => swipe.selectNiche(n)}
  onSelectCustom={(label) => {
    const slug = toNicheSlug(label)
    swipe.selectNiche(slug, 'researching')
    research.research(label)
  }}
/>
```

### `promptBuilder.ts`

- Signature changes to `buildPrompt(niche: NicheKey, ...)`  — since `NicheKey` is now `string | preset`
- `NICHE_CONTEXT` lookup uses `isPresetNiche(niche)`:
  ```typescript
  const nicheContext = isPresetNiche(niche)
    ? NICHE_CONTEXT[niche]
    : `${niche} businesses. Landing pages in this space should clearly communicate the value proposition, build trust through social proof, and drive conversions.`
  ```
- The niche-specific ternary for placeholder content also uses the same guard:
  ```typescript
  const nicheLabel = isPresetNiche(niche)
    ? (niche === 'coaching' ? 'coaching/consulting' : niche === 'ecommerce' ? 'e-commerce/DTC' : 'SaaS/tech')
    : niche

  // Used in prompt:
  `Placeholder content appropriate for the ${nicheLabel} niche`
  ```

### `NichePicker.tsx`

Split into two callback props:
```typescript
interface NichePickerProps {
  onSelectPreset: (niche: PresetNicheKey) => void
  onSelectCustom: (nicheLabel: string) => void
}
```

- Preset cards call `onSelectPreset(key)` — goes directly to swipe
- Custom niche submit calls `onSelectCustom(inputValue)` — triggers research flow in App.tsx

---

## API Endpoints

### POST `/api/research`

**Request:**
```json
{ "niche": "AI writing tools" }
```

**Process:**
1. Generate slug from niche string (e.g., `ai-writing-tools`)
2. Check `cache/[slug].json` — if exists and < 7 days old, return cached data
3. Call Claude API (`claude-sonnet-4-20250514`) with web search tool enabled:
   - Prompt: "Search the web for the top 10-12 competitor websites in the [niche] space. For each site, provide: name, URL, a one-line description of why their landing page is notable (mention conversion metrics or design strengths), and 3-5 design characteristics (e.g., 'Dark premium theme', 'Minimal navigation'). Also provide a one-sentence description of the niche itself. Focus on actual product/service websites, not review articles or listicles. Return as JSON."
4. Parse Claude's structured response into `Site[]` format
5. Auto-assign gradient placeholders (rotating through a preset palette of 12 gradient pairs)
6. Assign IDs using `${slug}-${index}` format (e.g., `ai-writing-tools-001`) — globally unique since slug is unique per niche
7. Save to `cache/[slug].json`
8. Return response

**Response:**
```json
{
  "niche": {
    "label": "AI Writing Tools",
    "description": "AI-powered writing assistants and content generation platforms"
  },
  "sites": [
    {
      "id": "ai-writing-tools-001",
      "name": "Jasper",
      "url": "https://jasper.ai",
      "whyNotable": "Enterprise AI writing — clean hero with product demo and social proof logos",
      "screenshotPlaceholder": { "gradient": ["#1a1a2e", "#6366f1"], "textColor": "#e0e7ff" },
      "characteristics": ["Product demo hero", "Enterprise positioning", "Logo bar social proof"]
    }
  ]
}
```

Notes:
- `niche.description` is generated by Claude as part of the research prompt
- `niche.icon` is omitted — custom niches use a generic icon (e.g., "🔍")
- Site IDs use `${slug}-${paddedIndex}` format to ensure global uniqueness

### GET `/api/screenshot?url=https://example.com`

**Process:**
1. Hash the URL using Node's built-in `crypto.createHash('md5')` for cache key
2. Check `cache/screenshots/[hash].png` — if exists, return cached
3. Get or create Playwright browser instance (see Playwright Details)
4. Open new page, navigate to URL
5. Wait strategy: `waitUntil: 'load'` + 2-second grace period via `page.waitForTimeout(2000)` — avoids the `networkidle` timeout trap on modern SPAs
6. Take viewport screenshot (1280x800, PNG)
7. Close page (not browser)
8. Save to cache
9. Return base64 data URI

**Response:**
```json
{ "screenshot": "data:image/png;base64,..." }
```

**Error handling:**
- Timeout (>15s total): return `{ "screenshot": null }`
- Navigation error: return `{ "screenshot": null }`
- Card keeps its gradient placeholder when screenshot is null

---

## Frontend Changes

### New Hook: `useResearch.ts`

```typescript
function useResearch() {
  // Returns: { status, sites, progress, error, research(niche: string), reset() }

  // research() flow:
  // 1. Set status='researching'
  // 2. POST /api/research with niche
  // 3. Set status='screenshotting', expose sites immediately
  // 4. Fire parallel /api/screenshot calls (max 3 concurrent via a simple queue)
  // 5. On each completion, update corresponding site's screenshot field, increment progress
  // 6. When all done (or all attempted, or 30s timeout), set status='done'
}
```

Key details:
- Max 3 concurrent screenshot requests (avoid overwhelming the server)
- Each screenshot failure is silent — the card keeps its placeholder
- The `sites` array is reactive — components re-render as screenshots arrive
- 30-second overall timeout: if screenshots are still in-flight after 30s, set `status='done'` anyway — remaining screenshots continue in background but the user can proceed
- `reset()` clears state for starting a new research

### Updated `NichePicker.tsx`

Grid changes to `grid-cols-1 md:grid-cols-2` (2x2 on desktop):
1. Coaching & Consulting (preset)
2. E-commerce & DTC (preset)
3. SaaS & Tech (preset)
4. **Custom Niche** — dashed border, + icon, different visual treatment

Custom niche card behavior:
- Click reveals a text input below the cards with placeholder: "e.g., AI writing tools, sustainable fashion..."
- "Research" button (disabled until input has ≥3 characters)
- On submit → calls `onSelectCustom(inputValue)`

### Updated `SwipeCard.tsx`

- If `site.screenshot` exists → render `<img>` with `object-cover` filling the gradient area, with the gradient as a loading background
- If not → keep current gradient placeholder (no change)
- Add "Visit Site ↗" link in the info bar for ALL cards (preset and custom): `<a href={site.url} target="_blank" rel="noopener">`

### Updated `App.tsx`

- New `'researching'` step:
  - Triggered when `onSelectCustom` is called
  - Sets niche slug via `swipe.selectNiche(nicheSlug)` and step to `'researching'`
  - Calls `research.research(nicheLabel)` to start the research
  - Shows progressive loading UI:
    - Phase 1 (status='researching'): Spinner + "Finding top sites in [niche]..."
    - Phase 2 (status='screenshotting'|'done'): Grid of site cards with screenshots filling in
    - "Start Swiping →" button appears when `status='done'`
  - On "Start Swiping": stores `research.sites` into `swipe.setCustomSites(sites)` and advances to `'swipe'`
- Preset niche flow unchanged — skips `'researching'` step, goes niche → swipe
- ProgressBar hides the "Research" dot for preset niches

---

## Caching Strategy

| What | Key | Location | TTL |
|------|-----|----------|-----|
| Research results | `[niche-slug].json` | `cache/` | 7 days |
| Screenshots | `[md5(url)].png` | `cache/screenshots/` | Permanent |

- `cache/` directory is gitignored
- Stale research results (>7 days) are re-fetched on next request
- Screenshots are permanent since websites change slowly at the visual level
- No cache size limits for MVP — can add LRU eviction later
- URL hashing uses Node's built-in `crypto.createHash('md5').update(url).digest('hex')`

---

## Playwright Details

- Use `playwright` package (not `@playwright/test`)
- `chromium.launch({ headless: true })` — no UI needed
- First run requires `npx playwright install chromium` to download the browser binary
- Viewport: 1280x800 (standard laptop viewport)
- Wait strategy: `page.goto(url, { waitUntil: 'load', timeout: 10000 })` followed by `page.waitForTimeout(2000)` grace period — avoids `networkidle` which hangs on SPAs with persistent connections
- `page.screenshot({ type: 'png' })` — viewport only, not full page
- Browser lifecycle:
  - Singleton browser instance stored in a module-level variable
  - Launched lazily on first screenshot request
  - Each screenshot opens a new page (tab) and closes it after
  - Cleanup: `server.httpServer?.on('close', () => browser?.close())` in the Vite plugin's `configureServer` hook
  - If `server.httpServer` is unavailable, accept that the browser process may leak on dev server restart (acceptable for dev tooling)

---

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Claude web search returns <3 sites | Show error: "Couldn't find enough sites. Try a more specific niche." |
| Claude web search returns 3-9 sites | Proceed with however many were found |
| Claude web search fails | Show error with retry button |
| Screenshot timeout (>15s) | Skip silently, card keeps gradient placeholder |
| Screenshot navigation error (403, etc.) | Skip silently |
| Playwright not installed | Show error: "Run `npx playwright install chromium` first" |
| All screenshots fail | Proceed with gradient placeholders — still functional |
| Cache read error | Re-fetch (treat as cache miss) |
| Custom niche localStorage hydration | `customSites` array is persisted alongside niche key — full state restored on reload |

---

## User Flow (Custom Niche)

1. User sees 4 niche cards (3 presets + Custom)
2. Clicks "Custom Niche" → text input appears
3. Types "AI writing tools" → clicks "Research"
4. Step transitions to `'researching'`
5. Sees spinner: "Finding top sites in AI writing tools..."
6. After ~3-5 seconds: 10-12 site cards appear in a grid with gradient placeholders
7. Screenshots start filling in one by one over the next 15-20 seconds
8. "Start Swiping →" button appears when research status is 'done' (all screenshots attempted or 30s timeout)
9. User clicks it → sites stored in swipe state, enters the normal swipe flow
10. Rest of the flow is unchanged: tag preferences → summary → generate

## User Flow (Preset Niche)

Unchanged from current behavior, except:
- SwipeCard now shows a "Visit Site ↗" link
- Static `sites.json` data still used (no research needed)
- `'researching'` step is skipped in the progress bar

---

## Out of Scope

- Screenshot refresh/update mechanism
- Custom niche suggestions/autocomplete
- Screenshot quality optimization (retina, etc.)
- Rate limiting on research endpoint
- Multiple concurrent research requests
- Production deployment (Playwright requires server-side — this is dev-only for now)
