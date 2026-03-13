const STORAGE_KEY = 'mmm-album-art-cache-v1'
const memory = new Map()
let hydrated = false

const FALLBACK_COVER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#g)"/>
  <circle cx="400" cy="400" r="180" fill="#334155"/>
  <circle cx="400" cy="400" r="70" fill="#94a3b8"/>
  <text x="400" y="690" text-anchor="middle" fill="#cbd5e1" font-size="36" font-family="Arial, sans-serif">
    Max Martin Machine
  </text>
</svg>`)

function hydrateCache() {
  if (hydrated) return
  hydrated = true
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    for (const [k, v] of Object.entries(parsed)) memory.set(k, v)
  } catch {
    // ignore
  }
}

function persistCache() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(memory.entries())))
  } catch {
    // ignore
  }
}

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function songKey(song) {
  return `${normalize(song.artist)}__${normalize(song.title)}`
}

function cleanTitle(title) {
  return String(title || '')
    .replace(/\((feat\.|ft\.|with)[^)]+\)/gi, '')
    .replace(/\[(feat\.|ft\.|with)[^\]]+\]/gi, '')
    .replace(/\s+-\s+remix.*$/i, '')
    .replace(/\s+feat\..*$/i, '')
    .replace(/\s+ft\..*$/i, '')
    .trim()
}

function cleanArtist(artist) {
  return String(artist || '')
    .replace(/\s+feat\..*$/i, '')
    .replace(/\s+ft\..*$/i, '')
    .replace(/\s+x\s+.+$/i, '')
    .replace(/\s*&\s+.+$/i, '')
    .trim()
}

function buildSearchTerms(song) {
  const title = cleanTitle(song.title)
  const artist = cleanArtist(song.artist)

  const candidates = [
    `${artist} ${title}`,
    `${title} ${artist}`,
    title,
  ]

  return [...new Set(candidates.map((item) => item.trim()).filter(Boolean))]
}

async function searchItunes(song) {
  const terms = buildSearchTerms(song)
  const settled = await Promise.allSettled(
    terms.map(async (term) => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&attribute=songTerm&limit=20`
      const response = await fetch(url)
      if (!response.ok) return []
      const data = await response.json()
      return Array.isArray(data?.results) ? data.results : []
    }),
  )

  const merged = settled
    .filter((item) => item.status === 'fulfilled')
    .flatMap((item) => item.value)

  const seen = new Set()
  return merged.filter((item) => {
    const key = `${item?.artistName || ''}__${item?.trackName || ''}__${item?.collectionName || ''}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function scoreCandidate(result, song) {
  const title = normalize(cleanTitle(song.title))
  const artist = normalize(cleanArtist(song.artist))
  const rTitle = normalize(result.trackName)
  const rArtist = normalize(result.artistName)

  let score = 0
  if (rTitle === title) score += 6
  if (rTitle.includes(title) || title.includes(rTitle)) score += 3
  if (rArtist === artist) score += 6
  if (rArtist.includes(artist) || artist.includes(rArtist)) score += 2

  if (title && !rTitle.includes(title) && !title.includes(rTitle)) score -= 4
  if (artist && !rArtist.includes(artist) && !artist.includes(rArtist)) score -= 4

  return score
}

function bestArtwork(results, song) {
  if (!Array.isArray(results) || !results.length) return ''
  const ranked = [...results].sort((a, b) => scoreCandidate(b, song) - scoreCandidate(a, song))
  const best = ranked[0]
  const raw = best?.artworkUrl100 || best?.artworkUrl60 || ''
  return raw ? raw.replace(/\/[0-9]+x[0-9]+bb\./, '/600x600bb.') : ''
}

function bestPreview(results, song) {
  if (!Array.isArray(results) || !results.length) return ''
  const ranked = [...results].sort((a, b) => scoreCandidate(b, song) - scoreCandidate(a, song))
  const best = ranked[0]
  return scoreCandidate(best, song) >= 8 ? best?.previewUrl || '' : ''
}

export async function getAlbumArt(song) {
  hydrateCache()

  const key = songKey(song)
  if (memory.has(key) && memory.get(key) !== FALLBACK_COVER) return memory.get(key)

  try {
    const results = await searchItunes(song)
    const art = bestArtwork(results, song) || FALLBACK_COVER
    if (art !== FALLBACK_COVER) {
      memory.set(key, art)
      persistCache()
    }
    return art
  } catch {
    return FALLBACK_COVER
  }
}

export async function getSongPreview(song) {
  hydrateCache()

  const key = `preview__${songKey(song)}`
  if (memory.has(key) && memory.get(key)) return memory.get(key)

  try {
    const results = await searchItunes(song)
    const preview = bestPreview(results, song) || ''
    if (preview) {
      memory.set(key, preview)
      persistCache()
    }
    return preview
  } catch {
    return ''
  }
}

export { FALLBACK_COVER }
