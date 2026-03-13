<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\components\EraTimeline.vue -->
<script setup>
import { ref } from 'vue'

const props = defineProps({
  eras: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])

const trackRef = ref(null)
const dragging = ref(false)
const startX = ref(0)
const startScroll = ref(0)

function setEra(era) {
  emit('update:modelValue', era)
}

function onPointerDown(event) {
  if (!trackRef.value) return
  dragging.value = true
  startX.value = event.clientX
  startScroll.value = trackRef.value.scrollLeft
  trackRef.value.setPointerCapture(event.pointerId)
}

function onPointerMove(event) {
  if (!dragging.value || !trackRef.value) return
  const delta = event.clientX - startX.value
  trackRef.value.scrollLeft = startScroll.value - delta
}

function onPointerEnd(event) {
  if (!trackRef.value) return
  dragging.value = false
  trackRef.value.releasePointerCapture(event.pointerId)
}
</script>

<template>
  <div
    ref="trackRef"
    class="glass no-scrollbar flex cursor-grab gap-3 overflow-x-auto rounded-2xl p-3 active:cursor-grabbing"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
    @pointerleave="onPointerEnd"
  >
    <button
      v-for="era in props.eras"
      :key="era"
      class="whitespace-nowrap rounded-full border px-4 py-2 text-sm transition"
      :class="
        era === props.modelValue
          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
          : 'border-slate-600 bg-slate-800/80 text-slate-300 hover:border-slate-400'
      "
      @click="setEra(era)"
    >
      {{ era }}
    </button>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  scrollbar-width: none;
}
</style>