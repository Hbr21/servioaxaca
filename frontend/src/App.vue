<script setup>
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

function salir() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-inner">
      <router-link to="/" class="brand">
        <span class="brand-badge">SO</span>
        <span class="brand-text">Servi<strong>Oaxaca</strong></span>
      </router-link>

      <nav class="nav-links">
        <router-link to="/" class="nav-link" :class="{ active: route.path === '/' }">
          Inicio
        </router-link>
        <template v-if="auth.logueado">
          <router-link
            to="/dashboard"
            class="nav-link"
            :class="{ active: route.path === '/dashboard' }"
          >
            Dashboard
          </router-link>
          <button type="button" class="btn-secondary nav-logout" @click="salir">
            Salir ({{ auth.usuario?.nombre?.split(' ')[0] }})
          </button>
        </template>
        <template v-else>
          <router-link to="/login" class="nav-link" :class="{ active: route.path === '/login' }">
            Iniciar sesión
          </router-link>
          <router-link to="/registro" class="nav-cta">
            Registrarme
          </router-link>
        </template>
      </nav>
    </div>
  </header>

  <main class="main-shell" :class="{ 'is-dashboard': route.path === '/dashboard' }">
    <router-view />
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span><strong>ServiOaxaca</strong> · Conectando oficios y clientes en Oaxaca</span>
      <div class="footer-links">
        <router-link to="/">Explorar</router-link>
        <router-link v-if="auth.logueado" to="/dashboard">Mi Dashboard</router-link>
        <template v-else>
          <router-link to="/login">Iniciar sesión</router-link>
          <router-link to="/registro">Registrarme</router-link>
        </template>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.topbar-inner {
  max-width: 1360px;
  margin: 0 auto;
  padding: 0.75rem 1.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--text);
  font-size: 1.15rem;
  text-decoration: none;
}

.brand:hover {
  text-decoration: none;
}

.brand-badge {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: linear-gradient(135deg, var(--primary), #14b8a6);
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  display: grid;
  place-items: center;
}

.brand-text strong {
  color: var(--primary);
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.nav-link {
  color: var(--text-muted);
  font-weight: 500;
  padding: 0.45rem 0.85rem;
  border-radius: var(--radius-sm);
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-link:hover {
  text-decoration: none;
  background: var(--surface-alt);
  color: var(--text);
}

.nav-link.active {
  background: var(--primary-soft);
  color: var(--primary);
}

.nav-cta {
  background: var(--primary);
  color: #fff;
  padding: 0.48rem 0.95rem;
  border-radius: var(--radius-sm);
  font-weight: 500;
}

.nav-cta:hover {
  background: var(--primary-hover);
  text-decoration: none;
}

.nav-logout {
  padding: 0.42rem 0.85rem;
  font-size: 0.9rem;
}

.main-shell {
  flex: 1;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 1.5rem 1.25rem 2.5rem;
}

.main-shell.is-dashboard {
  max-width: 1360px;
  padding: 1.25rem;
}

.site-footer {
  border-top: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 0.88rem;
}

.footer-inner {
  max-width: 1360px;
  margin: 0 auto;
  padding: 1rem 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.footer-links {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

@media (max-width: 640px) {
  .topbar-inner {
    padding: 0.65rem 1rem;
  }

  .main-shell,
  .main-shell.is-dashboard {
    padding: 1rem 0.85rem 2rem;
  }
}
</style>
