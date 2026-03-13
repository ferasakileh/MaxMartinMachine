<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\components\RankingTable.vue -->
<script setup>
import { TrophyIcon } from '@heroicons/vue/24/solid'

defineProps({
  rows: {
    type: Array,
    required: true,
  },
})
</script>

<template>
  <div class="glass overflow-hidden rounded-2xl">
    <div class="md:hidden divide-y divide-slate-700/70">
      <article v-for="(song, index) in rows" :key="song.id" class="p-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="inline-flex items-center gap-1 text-slate-300">
            <TrophyIcon v-if="index < 3" class="h-4 w-4 text-amber-300" />
            #{{ index + 1 }}
          </span>
          <strong class="font-mono text-sky-300">{{ Math.round(song.rating) }}</strong>
        </div>
        <p class="font-medium text-slate-100">{{ song.title }}</p>
        <p class="text-xs text-slate-400">{{ song.artist }}</p>
        <div class="mt-2 flex items-center justify-between text-xs text-slate-300">
          <span>{{ song.era }}</span>
          <span>{{ song.wins }}-{{ song.losses }}</span>
        </div>
      </article>
    </div>

    <div class="hidden md:block overflow-x-auto">
      <table class="w-full min-w-[700px] text-sm">
        <thead class="bg-slate-800/90 text-slate-300">
          <tr>
            <th class="px-4 py-3 text-left">#</th>
            <th class="px-4 py-3 text-left">Song</th>
            <th class="px-4 py-3 text-left">Era</th>
            <th class="px-4 py-3 text-right">Rating</th>
            <th class="px-4 py-3 text-right">W-L</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(song, index) in rows" :key="song.id" class="border-t border-slate-700/70">
            <td class="px-4 py-3 text-slate-300">
              <span class="inline-flex items-center gap-1">
                <TrophyIcon v-if="index < 3" class="h-4 w-4 text-amber-300" />
                {{ index + 1 }}
              </span>
            </td>
            <td class="px-4 py-3">
              <p class="font-medium text-slate-100">{{ song.title }}</p>
              <p class="text-xs text-slate-400">{{ song.artist }}</p>
            </td>
            <td class="px-4 py-3 text-slate-300">{{ song.era }}</td>
            <td class="px-4 py-3 text-right font-mono text-sky-300">{{ Math.round(song.rating) }}</td>
            <td class="px-4 py-3 text-right text-slate-300">{{ song.wins }}-{{ song.losses }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>