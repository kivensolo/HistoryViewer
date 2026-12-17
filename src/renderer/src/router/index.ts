import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/map', name: 'map', component: () => import('@/views/MapView.vue') },
    { path: '/dynasty/:id', name: 'dynasty', component: () => import('@/views/DynastyView.vue') },
    { path: '/figure/:id', name: 'figure', component: () => import('@/views/FigureView.vue') },
    { path: '/event/:id', name: 'event', component: () => import('@/views/EventView.vue') },
    { path: '/media/:id', name: 'media', component: () => import('@/views/MediaView.vue') },
    { path: '/search', name: 'search', component: () => import('@/views/SearchView.vue') },
    { path: '/events', name: 'events', component: () => import('@/views/EventsView.vue') },
    { path: '/gallery', name: 'gallery', component: () => import('@/views/GalleryView.vue') },
    { path: '/favorites', name: 'favorites', component: () => import('@/views/FavoritesView.vue') },
    { path: '/manage', name: 'manage', component: () => import('@/views/ManageView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

export default router
