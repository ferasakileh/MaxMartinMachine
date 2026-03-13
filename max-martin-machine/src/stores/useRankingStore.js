import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import songsData from '@/data/songs.json'

const BASE_RATING = 1200
const K_FACTOR = 32
const STORAGE_KEY = 'mmm-rankings-v1'

const ERA_DEFINITIONS = [
  { key: 'teen', label: 'Teen Pop Era (1998–2003)', from: 1998, to: 2003 },
  { key: 'dominance', label: 'Pop Dominance Era (2008–2014)', from: 2008, to: 2014 },
  { key: 'streaming', label: 'Streaming Pop Era (2015–2020)', from: 2015, to: 2020 },
  { key: 'modern', label: 'Modern Pop Era (2020–present)', from: 2020, to: Infinity },
]

function eraFromYear(year) {
  if (year <= 2003) return ERA_DEFINITIONS[0].label
  if (year >= 2008 && year <= 2014) return ERA_DEFINITIONS[1].label
  if (year >= 2015 && year <= 2020) return ERA_DEFINITIONS[2].label
  return ERA_DEFINITIONS[3].label
}

const seedSongs = () =>
  songsData.map((song) => ({
    ...song,
    era: eraFromYear(song.year),
    spotifyId: song.spotifyId ?? '',
    coverArt: song.coverArt ?? '', // no random image fallback
    rating: BASE_RATING,
    wins: 0,
    losses: 0,
    matches: 0,
  }))

export const useRankingStore = defineStore('ranking', () => {
  const songs = ref(seedSongs())
  const selectedEra = ref('All')

  const eras = computed(() => ['All', ...ERA_DEFINITIONS.map((era) => era.label)])

  const filteredSongs = computed(() =>
    selectedEra.value === 'All'
      ? songs.value
      : songs.value.filter((song) => song.era === selectedEra.value),
  )

  const rankings = computed(() =>
    [...filteredSongs.value].sort((a, b) => b.rating - a.rating || b.wins - a.wins),
  )

  function save() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        selectedEra: selectedEra.value,
        songs: songs.value.map(({ id, rating, wins, losses, matches }) => ({
          id,
          rating,
          wins,
          losses,
          matches,
        })),
      }),
    )
  }

  function hydrate() {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return

    try {
      const parsed = JSON.parse(raw)
      const base = seedSongs()
      const persistedMap = new Map((parsed.songs || []).map((item) => [item.id, item]))

      songs.value = base.map((song) => {
        const persisted = persistedMap.get(song.id)
        if (!persisted) return song

        return {
          ...song,
          rating: Number.isFinite(persisted.rating) ? persisted.rating : BASE_RATING,
          wins: Number.isFinite(persisted.wins) ? persisted.wins : 0,
          losses: Number.isFinite(persisted.losses) ? persisted.losses : 0,
          matches: Number.isFinite(persisted.matches) ? persisted.matches : 0,
        }
      })

      if (eras.value.includes(parsed.selectedEra)) {
        selectedEra.value = parsed.selectedEra
      }
    } catch {
      songs.value = seedSongs()
      selectedEra.value = 'All'
    }
  }

  function setEra(era) {
    selectedEra.value = eras.value.includes(era) ? era : 'All'
    save()
  }

  function getRandomPair() {
    const pool = filteredSongs.value
    if (pool.length < 2) return []

    const aIndex = Math.floor(Math.random() * pool.length)
    let bIndex = Math.floor(Math.random() * pool.length)
    while (bIndex === aIndex) {
      bIndex = Math.floor(Math.random() * pool.length)
    }
    return [pool[aIndex], pool[bIndex]]
  }

  function recordBattle(winnerId, loserId) {
    if (winnerId === loserId) return

    const winner = songs.value.find((s) => s.id === winnerId)
    const loser = songs.value.find((s) => s.id === loserId)
    if (!winner || !loser) return

    const expectedWinner = 1 / (1 + 10 ** ((loser.rating - winner.rating) / 400))
    const expectedLoser = 1 / (1 + 10 ** ((winner.rating - loser.rating) / 400))

    winner.rating = Math.round(winner.rating + K_FACTOR * (1 - expectedWinner))
    loser.rating = Math.round(loser.rating + K_FACTOR * (0 - expectedLoser))
    winner.wins += 1
    loser.losses += 1
    winner.matches += 1
    loser.matches += 1

    save()
  }

  function resetRankings() {
    songs.value = seedSongs()
    selectedEra.value = 'All'
    save()
  }

  hydrate()

  return {
    BASE_RATING,
    K_FACTOR,
    ERA_DEFINITIONS,
    songs,
    eras,
    selectedEra,
    filteredSongs,
    rankings,
    setEra,
    getRandomPair,
    recordBattle,
    resetRankings,
  }
})