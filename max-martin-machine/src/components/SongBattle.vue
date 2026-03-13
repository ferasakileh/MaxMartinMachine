<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\components\SongBattle.vue -->
<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import SongCard from '@/components/SongCard.vue'
import { generateBattleCommentary } from '@/services/aiCommentary'
import { getAlbumArt, getSongPreview } from '@/services/albumArt'
import { useRankingStore } from '@/stores/useRankingStore'

const store = useRankingStore()

const pair = ref([])
const animating = ref(false)
const direction = ref('right')
const commentary = ref('Queueing the next legendary matchup...')
const aiLoading = ref(false)

const dragCard = ref(null)
const dragStartX = ref(0)
const dragDeltaX = ref(0)
const activePointerId = ref(null)
const hasDragged = ref(false)
const suppressClick = ref(false)
const previewBySongId = ref({})
const previewLoadingSongId = ref(null)
const activePreviewSongId = ref(null)
const activePreviewPlaying = ref(false)
const battlePreviewAudioRef = ref(null)
const previewRequestId = ref(0)

const totalBattles = computed(() => store.songs.reduce((sum, song) => sum + song.matches, 0))
const eraPoolSize = computed(() => store.filteredSongs.length)
const canBattle = computed(() => pair.value.length >= 2)

const leftCardStyle = computed(() => {
  if (dragCard.value !== 'left') return null
  const x = Math.max(-120, Math.min(120, dragDeltaX.value))
  return { transform: `translateX(${x}px) rotate(${x * 0.06}deg)` }
})

const rightCardStyle = computed(() => {
  if (dragCard.value !== 'right') return null
  const x = Math.max(-120, Math.min(120, dragDeltaX.value))
  return { transform: `translateX(${x}px) rotate(${x * 0.06}deg)` }
})

function nextPair() {
  pair.value = store.getRandomPair()
  primePairMedia(pair.value)
}

function primePairMedia(songs) {
  for (const song of songs || []) {
    if (!song) continue
    void getAlbumArt(song)
    void prefetchPreview(song)
  }
}

async function setAiCommentary(winner, loser) {
  if (!winner || !loser) {
    commentary.value = 'New matchup is live. Vote for the stronger song.'
    return
  }

  aiLoading.value = true
  commentary.value = 'Generating live commentary...'
  commentary.value = await generateBattleCommentary({
    winner,
    loser,
    selectedEra: store.selectedEra,
    totalBattles: totalBattles.value,
  })
  aiLoading.value = false
}

function vote(winner, loser, dir) {
  if (animating.value || !winner || !loser) return
  direction.value = dir
  animating.value = true

  setTimeout(() => {
    store.recordBattle(winner.id, loser.id)
    nextPair()
    animating.value = false
  }, 220)

  setAiCommentary(winner, loser)
}

function skipPair() {
  if (animating.value) return
  animating.value = true
  commentary.value = 'Skipping to a fresh matchup...'
  setTimeout(() => {
    nextPair()
    animating.value = false
  }, 180)
}

async function ensurePreview(song) {
  if (!song) return ''
  if (Object.prototype.hasOwnProperty.call(previewBySongId.value, song.id)) {
    return previewBySongId.value[song.id]
  }

  previewLoadingSongId.value = song.id
  const preview = await getSongPreview(song)
  previewBySongId.value = { ...previewBySongId.value, [song.id]: preview }
  previewLoadingSongId.value = null
  return preview
}

async function prefetchPreview(song) {
  if (!song || Object.prototype.hasOwnProperty.call(previewBySongId.value, song.id)) return
  const preview = await getSongPreview(song)
  previewBySongId.value = { ...previewBySongId.value, [song.id]: preview }
}

async function toggleSongPreview(song) {
  if (!song || previewLoadingSongId.value === song.id) return

  if (activePreviewSongId.value === song.id && battlePreviewAudioRef.value) {
    if (battlePreviewAudioRef.value.paused) {
      await battlePreviewAudioRef.value.play().catch(() => {
        activePreviewPlaying.value = false
      })
    } else {
      battlePreviewAudioRef.value.pause()
    }
    return
  }

  const requestId = ++previewRequestId.value
  const preview = await ensurePreview(song)
  if (requestId !== previewRequestId.value) return
  if (!preview) return

  activePreviewSongId.value = song.id
}

function previewButtonLabel(songId) {
  if (previewLoadingSongId.value === songId) return 'Loading...'
  if (previewBySongId.value[songId] === '') return 'No Clip'
  if (activePreviewSongId.value === songId && activePreviewPlaying.value) return 'Pause Clip'
  return 'Play Clip'
}

function onCardPointerDown(event, cardKey) {
  dragCard.value = cardKey
  dragStartX.value = event.clientX
  dragDeltaX.value = 0
  activePointerId.value = event.pointerId
  hasDragged.value = false
  suppressClick.value = false
  event.currentTarget.setPointerCapture?.(event.pointerId)
}

function onCardPointerMove(event) {
  if (!dragCard.value || activePointerId.value !== event.pointerId) return
  dragDeltaX.value = event.clientX - dragStartX.value
  if (Math.abs(dragDeltaX.value) > 8) hasDragged.value = true
}

function onCardPointerUp(event) {
  if (activePointerId.value === event?.pointerId) {
    event.currentTarget?.releasePointerCapture?.(event.pointerId)
  }

  if (!dragCard.value || pair.value.length < 2) {
    dragCard.value = null
    dragDeltaX.value = 0
    activePointerId.value = null
    hasDragged.value = false
    return
  }

  if (dragCard.value === 'left' && dragDeltaX.value < -70) {
    vote(pair.value[0], pair.value[1], 'left')
    suppressClick.value = true
  } else if (dragCard.value === 'right' && dragDeltaX.value > 70) {
    vote(pair.value[1], pair.value[0], 'right')
    suppressClick.value = true
  }

  dragCard.value = null
  dragDeltaX.value = 0
  activePointerId.value = null
  hasDragged.value = false
}

function onCardClick(side) {
  if (suppressClick.value) {
    suppressClick.value = false
    return
  }
  if (hasDragged.value || !canBattle.value) return
  if (side === 'left') {
    vote(pair.value[0], pair.value[1], 'left')
  } else {
    vote(pair.value[1], pair.value[0], 'right')
  }
}

function onKeydown(event) {
  if (!canBattle.value || animating.value) return

  if (event.key === 'ArrowLeft') {
    vote(pair.value[0], pair.value[1], 'left')
  } else if (event.key === 'ArrowRight') {
    vote(pair.value[1], pair.value[0], 'right')
  } else if (event.key.toLowerCase() === 's') {
    skipPair()
  }
}

onMounted(() => {
  nextPair()
  if (pair.value.length >= 2) {
    commentary.value = `Live in ${store.selectedEra}: ${pair.value[0].title} vs ${pair.value[1].title}.`
  }
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})

watch(activePreviewSongId, async (songId) => {
  if (!songId) return
  const src = previewBySongId.value[songId]
  if (!src) return
  await Promise.resolve()
  if (!battlePreviewAudioRef.value) return
  battlePreviewAudioRef.value.currentTime = 0
  await battlePreviewAudioRef.value.play().catch(() => {
    activePreviewPlaying.value = false
  })
})

watch(
  () => pair.value.map((song) => song?.id).join('|'),
  () => {
    const pairIds = new Set(pair.value.map((song) => song?.id))
    if (activePreviewSongId.value && !pairIds.has(activePreviewSongId.value)) {
      if (battlePreviewAudioRef.value) {
        battlePreviewAudioRef.value.pause()
        battlePreviewAudioRef.value.currentTime = 0
      }
      activePreviewSongId.value = null
      activePreviewPlaying.value = false
    }
  },
)

watch(
  () => store.selectedEra,
  () => {
    nextPair()
    if (pair.value.length >= 2) {
      commentary.value = `Era switched to ${store.selectedEra}. New battle is ready.`
    }
  },
)
</script>

<template>
  <section class="space-y-5">

    <p class="rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-3 text-sm text-slate-300">
      <strong class="text-sky-300"></strong> {{ commentary }}
      <span v-if="aiLoading" class="ml-2 inline-flex h-2 w-2 animate-pulse rounded-full bg-sky-300" />
    </p>

    <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
      <p>Tip: drag cards or use keyboard (← left vote, → right vote, S skip).</p>
      <button
        class="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-slate-200 hover:border-sky-400"
        @click="skipPair"
      >
        Skip Matchup
      </button>
    </div>

    <div v-if="pair.length < 2" class="glass rounded-2xl p-8 text-center text-slate-300">
      Not enough songs in this era. Select another era and try again.
    </div>

    <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,320px)_auto_minmax(0,320px)] xl:items-center xl:justify-center">
      <div
        class="mx-auto w-full max-w-[300px] transition duration-200"
        :class="animating && direction === 'left' ? '-translate-x-8 opacity-20' : ''"
        :style="leftCardStyle"
      >
        <div
          class="touch-none rounded-2xl"
          @pointerdown="onCardPointerDown($event, 'left')"
          @pointermove="onCardPointerMove"
          @pointerup="onCardPointerUp($event)"
          @pointercancel="onCardPointerUp($event)"
        >
          <SongCard :song="pair[0]" compact clickable swipe-mode @select="onCardClick('left')" />
        </div>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button
            class="w-full rounded-xl border border-slate-600 bg-slate-800 py-2 text-sm text-slate-200 hover:border-sky-400"
            @click="vote(pair[0], pair[1], 'left')"
          >
            Vote Left
          </button>
          <button
            class="w-full rounded-xl border border-sky-500/40 bg-sky-500/10 py-2 text-sm text-sky-200 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="previewLoadingSongId === pair[0].id || previewBySongId[pair[0].id] === ''"
            @click="toggleSongPreview(pair[0])"
          >
            {{ previewButtonLabel(pair[0].id) }}
          </button>
        </div>
      </div>

      <div class="hidden self-center items-center justify-center xl:flex">
        <span class="rounded-full border border-slate-600 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-300">VS</span>
      </div>

      <div
        class="mx-auto w-full max-w-[300px] transition duration-200"
        :class="animating && direction === 'right' ? 'translate-x-8 opacity-20' : ''"
        :style="rightCardStyle"
      >
        <div
          class="touch-none rounded-2xl"
          @pointerdown="onCardPointerDown($event, 'right')"
          @pointermove="onCardPointerMove"
          @pointerup="onCardPointerUp($event)"
          @pointercancel="onCardPointerUp($event)"
        >
          <SongCard :song="pair[1]" compact clickable swipe-mode @select="onCardClick('right')" />
        </div>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button
            class="w-full rounded-xl border border-slate-600 bg-slate-800 py-2 text-sm text-slate-200 hover:border-sky-400"
            @click="vote(pair[1], pair[0], 'right')"
          >
            Vote Right
          </button>
          <button
            class="w-full rounded-xl border border-sky-500/40 bg-sky-500/10 py-2 text-sm text-sky-200 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="previewLoadingSongId === pair[1].id || previewBySongId[pair[1].id] === ''"
            @click="toggleSongPreview(pair[1])"
          >
            {{ previewButtonLabel(pair[1].id) }}
          </button>
        </div>
      </div>
    </div>

    <section v-if="activePreviewSongId && previewBySongId[activePreviewSongId]" class="glass rounded-2xl border border-slate-700/80 p-3">
      <p class="mb-2 text-xs text-slate-300">Now playing battle clip</p>
      <audio
        ref="battlePreviewAudioRef"
        :src="previewBySongId[activePreviewSongId]"
        class="w-full"
        preload="none"
        controls
        @play="activePreviewPlaying = true"
        @pause="activePreviewPlaying = false"
        @ended="activePreviewPlaying = false"
      />
    </section>
  </section>
</template>