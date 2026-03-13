import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import songsData from '@/data/songs.json'

const STORAGE_KEY = 'mmm-rankings-v1'
const DEFAULT_SORT = 'rating_desc'
const SORT_OPTIONS = ['rating_desc', 'rating_asc', 'title_asc', 'title_desc', 'year_desc', 'year_asc']

function seedSongs() {
  return songsData.map((song) => ({
    ...song,
    rating: 1,
    wins: 0,
    losses: 0,
    matches: 0,
  }))
}

export const useRankingStore = defineStore('ranking', () => {
  const songs = ref(seedSongs())
  const selectedEra = ref('All')
  const sortBy = ref(DEFAULT_SORT)

  const eras = computed(() => {
    const allEras = ['All', ...new Set(songs.value.map((song) => song.era))]
    return allEras
  })

  const filteredSongs = computed(() => {
    if (selectedEra.value === 'All') {
      return songs.value
    }
    return songs.value.filter((song) => song.era === selectedEra.value)
  })

  const sortedSongs = computed(() => {
    const list = [...filteredSongs.value]
    switch (sortBy.value) {
      case 'rating_asc':
        return list.sort((a, b) => a.rating - b.rating || a.title.localeCompare(b.title))
      case 'title_asc':
        return list.sort((a, b) => a.title.localeCompare(b.title))
      case 'title_desc':
        return list.sort((a, b) => b.title.localeCompare(a.title))
      case 'year_desc':
        return list.sort((a, b) => b.year - a.year || b.rating - a.rating)
      case 'year_asc':
        return list.sort((a, b) => a.year - b.year || b.rating - a.rating)
      case 'rating_desc':
      default:
        return list.sort((a, b) => b.rating - a.rating || b.wins - a.wins)
    }
  })

  const rankings = computed(() => sortedSongs.value)

  function save() {
    const payload = {
      selectedEra: selectedEra.value,
      sortBy: sortBy.value,
      songs: songs.value.map(({ id, rating, wins, losses, matches }) => ({
        id,
        rating,
        wins,
        losses,
        matches,
      })),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }

  function hydrate() {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      songs.value = seedSongs()
      selectedEra.value = 'All'
      sortBy.value = DEFAULT_SORT
      return
    }

    try {
      const parsed = JSON.parse(raw)
      songs.value = parsed.songs

      const erasList = ['All', ...new Set(songs.value.map((song) => song.era))]
      eras.value = erasList

      if (eras.value.includes(parsed.selectedEra)) {
        selectedEra.value = parsed.selectedEra
      }

      if (SORT_OPTIONS.includes(parsed.sortBy)) {
        sortBy.value = parsed.sortBy
      }
    } catch {
      songs.value = seedSongs()
      selectedEra.value = 'All'
      sortBy.value = DEFAULT_SORT
    }
  }

  function setEra(nextEra) {
    selectedEra.value = eras.value.includes(nextEra) ? nextEra : 'All'
    save()
  }

  function setSort(nextSort) {
    sortBy.value = SORT_OPTIONS.includes(nextSort) ? nextSort : DEFAULT_SORT
    save()
  }

  function getRandomPair() {
    const shuffled = [...songs.value].sort(() => 0.5 - Math.random())
    return shuffled.slice(0, 2)
  }

  function recordBattle(winnerId, loserId) {
    const winner = songs.value.find((song) => song.id === winnerId)
    const loser = songs.value.find((song) => song.id === loserId)

    if (winner && loser) {
      winner.wins++
      loser.losses++
      winner.rating = Math.max(1, winner.rating + 1)
      loser.rating = Math.max(1, loser.rating - 1)
      songs.value = [...songs.value]
      save()
    }
  }

  function resetRankings() {
    songs.value = seedSongs()
    selectedEra.value = 'All'
    sortBy.value = DEFAULT_SORT
    localStorage.removeItem(STORAGE_KEY)
  }

  hydrate()

  return {
    songs,
    eras,
    selectedEra,
    filteredSongs,
    sortedSongs,
    rankings,
    sortBy,
    sortOptions: SORT_OPTIONS,
    setEra,
    setSort,
    getRandomPair,
    recordBattle,
    resetRankings,
  }
})