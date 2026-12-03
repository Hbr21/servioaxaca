import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Registro from '../views/Registro.vue'
import RecuperarPassword from '../views/RecuperarPassword.vue'
import Dashboard from '../views/Dashboard.vue'
import PerfilProfesional from '../views/PerfilProfesional.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/login', component: Login },
    { path: '/registro', component: Registro },
    { path: '/recuperar', component: RecuperarPassword },
    { path: '/profesional/:id', component: PerfilProfesional },
    { path: '/dashboard', component: Dashboard, meta: { requiereAuth: true } },
  ],
})

// Si la ruta exige sesión y no la hay, manda al login
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiereAuth && !auth.logueado) return '/login'
})

export default router
