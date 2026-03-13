<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\views\RankingsView.vue -->
<script setup>
import { ArrowPathIcon } from '@heroicons/vue/24/solid'
import RankingTable from '@/components/RankingTable.vue'
import { useRankingStore } from '@/stores/useRankingStore'

const store = useRankingStore()
</script>

<template>
  <section class="space-y-6">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-white">Rankings</h1>
      </div>

      <button
        class="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-200 hover:bg-rose-500/20"
        @click="store.resetRankings"
      >
        <ArrowPathIcon class="h-4 w-4" />
        Reset Rankings
      </button>
    </header>

    <RankingTable :rows="store.rankings" />
  </section>
</template>