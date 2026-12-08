/**
 * router/index.ts
 *
 * Manual routes for ./src/pages/*.vue
 */

// Composables
import { createRouter, createWebHistory } from 'vue-router'
import Courses from '@/pages/courses.vue'
import Index from '@/pages/index.vue'
import Permissions from '@/pages/permissions.vue'
import Users from '@/pages/users.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: Index,
    },
    {
      path: '/users',
      name: 'users',
      component: Users,
    },
    {
      path: '/courses',
      name: 'courses',
      component: Courses,
    },
    {
      path: '/permissions',
      name: 'permissions',
      component: Permissions,
    },
  ],
})

export default router
