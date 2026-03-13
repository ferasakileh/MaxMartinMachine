<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\views\HomeView.vue -->
<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import SongCard from '@/components/SongCard.vue'
import { FALLBACK_COVER, getAlbumArt, getSongPreview } from '@/services/albumArt'
import { useRankingStore } from '@/stores/useRankingStore'

const store = useRankingStore()
const daySeed = computed(() => Math.floor(Date.now() / 86_400_000))

const songOfTheDay = computed(() => {
  if (!store.songs.length) return null
  return store.songs[daySeed.value % store.songs.length]
})

const songOfTheDayCover = ref(FALLBACK_COVER)
const songPreviewUrl = ref('')
const previewLoading = ref(false)
const isPreviewPlaying = ref(false)
const previewAudioRef = ref(null)

async function loadSongOfTheDayCover() {
  const song = songOfTheDay.value
  if (!song) {
    songOfTheDayCover.value = FALLBACK_COVER
    return
  }

  songOfTheDayCover.value = song.coverArt || FALLBACK_COVER
  if (song.coverArt) return
  songOfTheDayCover.value = await getAlbumArt(song)
}

async function loadSongOfTheDayPreview() {
  const song = songOfTheDay.value

  if (previewAudioRef.value) {
    previewAudioRef.value.pause()
    previewAudioRef.value.currentTime = 0
  }

  isPreviewPlaying.value = false
  songPreviewUrl.value = ''

  if (!song) return

  previewLoading.value = true
  songPreviewUrl.value = await getSongPreview(song)
  previewLoading.value = false
}

async function togglePreview() {
  if (!previewAudioRef.value || !songPreviewUrl.value) return

  if (sharedAudioRef.value && !sharedAudioRef.value.paused) {
    sharedAudioRef.value.pause()
  }

  if (previewAudioRef.value.paused) {
    try {
      await previewAudioRef.value.play()
    } catch {
      isPreviewPlaying.value = false
    }
    return
  }
  previewAudioRef.value.pause()
}

watch(
  () => songOfTheDay.value?.id,
  async () => {
    await Promise.all([loadSongOfTheDayCover(), loadSongOfTheDayPreview()])
  },
  { immediate: true },
)

const spotlightSongs = computed(() => {
  const recommendationId = songOfTheDay.value?.id
  return store.rankings.filter((song) => song.id !== recommendationId).slice(0, 6)
})

const topThree = computed(() => store.rankings.slice(0, 3))

const sharedAudioRef = ref(null)
const sharedPreviewSongId = ref(null)
const sharedPreviewPlaying = ref(false)
const sharedPreviewLoadingId = ref(null)
const previewBySongId = ref({})

const sharedPreviewSong = computed(() =>
  store.songs.find((song) => song.id === sharedPreviewSongId.value) || null,
)

const sharedPreviewUrl = computed(() =>
  sharedPreviewSongId.value ? previewBySongId.value[sharedPreviewSongId.value] || '' : '',
)

function hasKnownPreviewMiss(songId) {
  return Object.prototype.hasOwnProperty.call(previewBySongId.value, songId) && !previewBySongId.value[songId]
}

async function ensureSongPreview(song) {
  if (Object.prototype.hasOwnProperty.call(previewBySongId.value, song.id)) {
    return previewBySongId.value[song.id]
  }

  sharedPreviewLoadingId.value = song.id
  const url = await getSongPreview(song)
  previewBySongId.value = { ...previewBySongId.value, [song.id]: url }
  sharedPreviewLoadingId.value = null
  return url
}

async function toggleSharedPreview(song) {
  if (sharedPreviewLoadingId.value === song.id) return

  if (previewAudioRef.value && !previewAudioRef.value.paused) {
    previewAudioRef.value.pause()
  }

  if (sharedPreviewSongId.value === song.id && sharedAudioRef.value) {
    if (sharedAudioRef.value.paused) {
      try {
        await sharedAudioRef.value.play()
      } catch {
        sharedPreviewPlaying.value = false
      }
    } else {
      sharedAudioRef.value.pause()
    }
    return
  }

  sharedPreviewSongId.value = song.id
  const url = await ensureSongPreview(song)
  if (!url) return

  await nextTick()
  if (!sharedAudioRef.value) return
  sharedAudioRef.value.currentTime = 0

  try {
    await sharedAudioRef.value.play()
  } catch {
    sharedPreviewPlaying.value = false
  }
}

function sharedPreviewButtonLabel(songId) {
  if (sharedPreviewLoadingId.value === songId) return 'Loading...'
  if (hasKnownPreviewMiss(songId)) return 'No Clip'
  if (sharedPreviewSongId.value === songId && sharedPreviewPlaying.value) return 'Pause Clip'
  return 'Play Clip'
}

const quickStats = computed(() => {
  const songs = store.songs
  const totalSongs = songs.length
  const totalMatches = songs.reduce((sum, song) => sum + song.matches, 0)
  const avgRating =
    totalSongs > 0
      ? Math.round(songs.reduce((sum, song) => sum + song.rating, 0) / totalSongs)
      : store.BASE_RATING

  return [
    { label: 'Songs', value: totalSongs },
    { label: 'Battles', value: totalMatches },
    { label: 'Avg Score', value: avgRating },
  ]
})
</script>

<template>
  <section class="space-y-6 sm:space-y-8">
    <header class="glass relative overflow-hidden rounded-3xl border-sky-400/20 p-4 sm:p-6">
      <div class="pointer-events-none absolute inset-0">
        <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-sky-500/15 blur-3xl" />
        <div class="absolute -left-14 bottom-0 h-36 w-36 rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      <div class="relative grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div class="space-y-2.5 sm:space-y-3">
          <p class="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Live Pop Dashboard</p>
          <h1 class="text-xl font-bold text-white sm:text-3xl">Today’s Max Martin</h1>
          <p class="max-w-2xl text-xs text-slate-300 sm:text-sm">
            Discover one daily recommendation, follow what is trending right now, and jump into quick
            song battles.
          </p>
          <div class="flex flex-wrap gap-1.5 sm:gap-2">
            <span
              v-for="stat in quickStats"
              :key="stat.label"
              class="rounded-full border border-slate-600 bg-slate-800/70 px-2.5 py-1 text-[11px] text-slate-200 sm:px-3 sm:text-xs"
            >
              <strong class="mr-1 text-sky-300">{{ stat.value }}</strong>{{ stat.label }}
            </span>
          </div>
        </div>

        <aside v-if="songOfTheDay" class="glass w-full max-w-sm rounded-2xl border border-slate-600 p-3">
          <p class="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-300">Song of the Day</p>
          <div class="flex items-center gap-3">
            <img
              :src="songOfTheDayCover"
              :alt="`${songOfTheDay.title} cover art`"
              class="h-14 w-14 rounded-xl object-cover sm:h-16 sm:w-16"
              loading="lazy"
              @error="songOfTheDayCover = FALLBACK_COVER"
            />
            <div class="min-w-0">
              <h2 class="truncate text-xs font-semibold text-white sm:text-sm">{{ songOfTheDay.title }}</h2>
              <p class="truncate text-xs text-slate-300">{{ songOfTheDay.artist }}</p>
              <p class="mt-1 text-xs text-slate-400">{{ songOfTheDay.era }} • {{ songOfTheDay.year }}</p>
            </div>
          </div>

          <div class="mt-3 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <button
                class="rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="previewLoading || !songPreviewUrl"
                @click="togglePreview"
              >
                {{ previewLoading ? 'Loading clip...' : isPreviewPlaying ? 'Pause Clip' : 'Play 30s Clip' }}
              </button>
              <span class="text-[11px] text-slate-400">Preview via iTunes</span>
            </div>

            <audio
              v-if="songPreviewUrl"
              ref="previewAudioRef"
              :src="songPreviewUrl"
              class="w-full"
              preload="none"
              controls
              @play="isPreviewPlaying = true"
              @pause="isPreviewPlaying = false"
              @ended="isPreviewPlaying = false"
            />

            <p v-else-if="!previewLoading" class="text-xs text-slate-400">No preview clip available for this song.</p>
          </div>
        </aside>
      </div>
    </header>

    <section class="space-y-2.5 sm:space-y-3">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-lg font-semibold text-white sm:text-xl">Leaderboard</h2>
        <span class="text-xs uppercase tracking-wide text-slate-400">1st • 2nd • 3rd</span>
      </div>

      <div class="grid gap-2.5 md:grid-cols-3 sm:gap-3">
        <article
          v-for="(song, index) in topThree"
          :key="song.id"
          class="glass rounded-2xl border p-3 sm:p-4"
          :class="
            index === 0
              ? 'border-amber-300/50 bg-amber-500/10'
              : index === 1
                ? 'border-slate-300/40 bg-slate-400/10'
                : 'border-orange-300/40 bg-orange-500/10'
          "
        >
          <div class="mb-2 flex items-center justify-between">
            <span
              class="rounded-full px-2 py-1 text-xs font-semibold"
              :class="
                index === 0
                  ? 'bg-amber-300/20 text-amber-200'
                  : index === 1
                    ? 'bg-slate-300/20 text-slate-200'
                    : 'bg-orange-300/20 text-orange-200'
              "
            >
              {{ index + 1 }}{{ index === 0 ? 'st' : index === 1 ? 'nd' : 'rd' }} Place
            </span>
            <span class="text-xs text-slate-300">{{ song.wins }} wins</span>
          </div>

          <p class="truncate text-xs font-semibold text-slate-100 sm:text-sm">{{ song.title }}</p>
          <p class="truncate text-xs text-slate-400">{{ song.artist }}</p>

          <div class="mt-3 flex items-center justify-between text-xs">
            <span class="text-slate-400">Score</span>
            <strong class="font-mono text-sky-300">{{ Math.round(song.rating) }}</strong>
          </div>

          <button
            class="mt-3 rounded-lg border border-sky-400/40 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="sharedPreviewLoadingId === song.id || hasKnownPreviewMiss(song.id)"
            @click="toggleSharedPreview(song)"
          >
            {{ sharedPreviewButtonLabel(song.id) }}
          </button>
        </article>
      </div>
    </section>

    <section class="space-y-2.5 sm:space-y-3">
      <h2 class="text-lg font-semibold text-white sm:text-xl">Top Right Now</h2>
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div v-for="song in spotlightSongs" :key="song.id" class="space-y-2">
          <SongCard :song="song" compact />
          <button
            class="w-full rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="sharedPreviewLoadingId === song.id || hasKnownPreviewMiss(song.id)"
            @click="toggleSharedPreview(song)"
          >
            {{ sharedPreviewButtonLabel(song.id) }}
          </button>
        </div>
      </div>
    </section>

    <section v-if="sharedPreviewSong && sharedPreviewUrl" class="glass rounded-2xl border border-slate-600 p-4">
      <div class="mb-2 flex items-center justify-between gap-2">
        <div>
          <p class="text-xs uppercase tracking-wide text-slate-400">Now Playing Preview</p>
          <p class="text-sm font-semibold text-white">{{ sharedPreviewSong.title }} — {{ sharedPreviewSong.artist }}</p>
        </div>
      </div>
      <audio
        ref="sharedAudioRef"
        :src="sharedPreviewUrl"
        class="w-full"
        preload="none"
        controls
        @play="sharedPreviewPlaying = true"
        @pause="sharedPreviewPlaying = false"
        @ended="sharedPreviewPlaying = false"
      />
    </section>

    <div class="flex flex-wrap gap-3">
      <RouterLink
        to="/battle"
        class="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
      >
        Start Song Battle
      </RouterLink>
      <RouterLink
        to="/rankings"
        class="rounded-xl border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-slate-400"
      >
        View Rankings
      </RouterLink>
    </div>
  </section>
</template>
