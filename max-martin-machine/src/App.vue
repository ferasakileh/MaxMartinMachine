<!-- filepath: c:\Users\feras\Documents\workspace\MaxMartinMachine\max-martin-machine\src\App.vue -->
<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="mx-auto min-h-screen w-full max-w-6xl px-3 py-4 sm:px-6 lg:px-8">
    <header
      class="glass group relative mb-4 overflow-hidden rounded-3xl border-sky-400/20 bg-gradient-to-br from-slate-800/80 to-slate-900/80 p-4 sm:p-6 transition duration-300 hover:-translate-y-0.5 hover:shadow-glow"
    >
      <div class="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <div class="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-sky-400/20 blur-2xl" />
        <div class="absolute -bottom-10 -left-8 h-24 w-24 rounded-full bg-fuchsia-400/20 blur-2xl" />
      </div>

      <div class="relative space-y-3">
        <h1 class="text-2xl font-bold tracking-tight text-white sm:text-4xl">Max Martin Machine</h1>
        <p class="max-w-2xl text-sm text-slate-300 sm:text-base">
          An ode to the legendary producer's best work.
        </p>
      </div>
    </header>

    <nav class="glass mb-6 flex flex-wrap items-center gap-2 rounded-2xl p-2">
      <RouterLink
        to="/era-map"
        class="rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-200 hover:bg-slate-700/70"
        active-class="bg-sky-500/20 text-sky-200"
      >
        Home
      </RouterLink>
      <RouterLink
        to="/battle"
        class="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-slate-700/70"
        active-class="bg-sky-500/20 text-sky-200"
      >
        Song Battle
      </RouterLink>
      <RouterLink
        to="/rankings"
        class="rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-slate-700/70"
        active-class="bg-sky-500/20 text-sky-200"
      >
        Rankings
      </RouterLink>
    </nav>

    <RouterView />
  </div>
</template>