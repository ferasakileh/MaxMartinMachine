import { createRouter, createWebHistory } from 'vue-router'

const HomeView = () => import('@/views/HomeView.vue')
const BattleView = () => import('@/views/BattleView.vue')
const RankingsView = () => import('@/views/RankingsView.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/era-map' },
    { path: '/era-map', name: 'era-map', component: HomeView },
    { path: '/battle', name: 'battle', component: BattleView },
    { path: '/rankings', name: 'rankings', component: RankingsView },
  ],
})

export default router
