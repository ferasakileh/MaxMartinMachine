<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\components\SongCard.vue -->
<script setup>
import { ref, watch } from 'vue'
import { MusicalNoteIcon, CalendarDaysIcon } from '@heroicons/vue/24/solid'
import { getAlbumArt, FALLBACK_COVER } from '@/services/albumArt'

const props = defineProps({
  song: {
    type: Object,
    required: true,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  clickable: {
    type: Boolean,
    default: false,
  },
  swipeMode: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['select'])

const coverSrc = ref(props.song.coverArt || FALLBACK_COVER)

async function loadCover() {
  coverSrc.value = props.song.coverArt || FALLBACK_COVER
  if (props.song.coverArt) return
  coverSrc.value = await getAlbumArt(props.song)
}

watch(
  () => props.song?.id,
  () => {
    loadCover()
  },
  { immediate: true },
)
</script>

<template>
  <article
    class="glass w-full rounded-2xl transition duration-200"
    :class="[
      clickable ? 'cursor-pointer hover:-translate-y-0.5 hover:border-sky-400/60 hover:shadow-glow' : '',
      compact ? 'p-2.5 sm:p-3' : 'p-4',
      swipeMode ? 'select-none' : '',
    ]"
    :draggable="false"
    @dragstart.prevent
    @click="$emit('select', song)"
  >
    <img
      :src="coverSrc"
      :alt="`${song.title} cover art`"
      class="mb-2.5 w-full aspect-square rounded-xl object-cover sm:mb-3"
      :draggable="false"
      loading="lazy"
      @dragstart.prevent
      @error="coverSrc = FALLBACK_COVER"
    />

    <div class="mb-2 flex items-center justify-between gap-3">
      <span
        class="inline-flex items-center rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-xs text-sky-300"
      >
        <MusicalNoteIcon class="mr-1 h-3.5 w-3.5" />
        {{ song.era }}
      </span>
      <span class="inline-flex items-center text-xs text-slate-300">
        <CalendarDaysIcon class="mr-1 h-3.5 w-3.5" />
        {{ song.year }}
      </span>
    </div>

    <h3 :class="compact ? 'line-clamp-2 text-base font-semibold text-slate-100' : 'line-clamp-2 text-lg font-semibold text-slate-100'">
      {{ song.title }}
    </h3>
    <p :class="compact ? 'text-xs text-slate-400 sm:text-sm' : 'text-sm text-slate-400'">{{ song.artist }}</p>
    <p class="mt-1 text-xs uppercase tracking-wide text-slate-500">{{ song.style }}</p>
    <p v-if="!compact" class="mt-2 text-sm text-slate-300">{{ song.description }}</p>

    <div :class="compact ? 'mt-3 flex items-center justify-between text-xs sm:text-sm' : 'mt-4 flex items-center justify-between text-sm'">
      <span class="text-slate-400">Rating</span>
      <strong class="font-mono text-sky-300">{{ Math.round(song.rating) }}</strong>
    </div>

    <iframe
      v-if="!compact && song.spotifyId"
      class="mt-3 h-20 w-full rounded-lg"
      :src="`https://open.spotify.com/embed/track/${song.spotifyId}?utm_source=generator`"
      title="Spotify player"
      loading="lazy"
      frameborder="0"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    />
  </article>
</template>