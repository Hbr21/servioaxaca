<script setup>
import { ref, onMounted } from 'vue'
import { apiProfesionales } from '../api'
import { useAuthStore } from '../stores/auth'
import TarjetaProfesional from '../components/TarjetaProfesional.vue'

const auth = useAuthStore()
const profesionales = ref([])
const oficios = ref([])
const q = ref('')
const oficio = ref('')
const error = ref('')

async function cargar(params = {}) {
  error.value = ''
  try {
    const { data } = await apiProfesionales.get('/profesionales', { params })
    profesionales.value = data
  } catch {
    error.value = 'No se pudo conectar con el servicio de profesionales'
  }
}

onMounted(async () => {
  const [profs, ofs] = await Promise.allSettled([
    apiProfesionales.get('/profesionales'),
    apiProfesionales.get('/oficios'),
  ])
  if (profs.status === 'fulfilled') {
    profesionales.value = profs.value.data
  } else {
    error.value = 'No se pudo conectar con el servicio de profesionales'
  }
  if (ofs.status === 'fulfilled') {
    oficios.value = ofs.value.data
  }
})

function buscar() {
  const params = {}
  if (q.value.trim()) params.q = q.value.trim()
  if (oficio.value) params.oficio = oficio.value
  cargar(params)
}

function limpiar() {
  q.value = ''
  oficio.value = ''
  cargar()
}
</script>

<template>
  <section class="hero">
    <div class="hero-content">
      <span class="hero-tag">Oaxaca · Servicios locales</span>
      <h1>Encuentra profesionales de confianza cerca de ti</h1>
      <p>
        Plomería, electricidad, carpintería, pintura y más oficios verificados en un solo lugar.
      </p>
      <div class="hero-actions">
        <router-link v-if="auth.logueado" to="/dashboard" class="cta-primary">
          Ir a mi Dashboard
        </router-link>
        <template v-else>
          <router-link to="/registro" class="cta-primary">Crear cuenta gratis</router-link>
          <router-link to="/login" class="cta-secondary">Iniciar sesión</router-link>
        </template>
      </div>
    </div>
  </section>

  <form class="card buscador" @submit.prevent="buscar">
    <input v-model="q" placeholder="Buscar por oficio, nombre o colonia..." />
    <select v-model="oficio">
      <option value="">Todos los oficios</option>
      <option v-for="o in oficios" :key="o.id" :value="o.nombre">{{ o.nombre }}</option>
    </select>
    <div class="buscador-btns">
      <button type="submit">Buscar</button>
      <button type="button" class="btn-secondary" @click="limpiar">Limpiar</button>
    </div>
  </form>

  <div class="section-head">
    <div>
      <h2>Profesionales disponibles</h2>
      <p>Explora el directorio público o inicia sesión para enviar una solicitud</p>
    </div>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <div v-else-if="!profesionales.length" class="empty-state">
    No se encontraron profesionales con esos criterios.
  </div>

  <div v-else class="grid">
    <TarjetaProfesional v-for="p in profesionales" :key="p.id" :profesional="p" />
  </div>
</template>

<style scoped>
.hero {
  background: linear-gradient(135deg, #0f766e 0%, #115e59 55%, #134e4a 100%);
  color: #ffffff;
  border-radius: var(--radius);
  padding: 2.25rem 2rem;
  margin-bottom: 1.5rem;
  box-shadow: var(--shadow);
}

.hero-content {
  max-width: 680px;
}

.hero-tag {
  display: inline-block;
  background: rgba(255, 255, 255, 0.16);
  color: #ccfbf1;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  margin-bottom: 0.75rem;
}

.hero h1 {
  color: #ffffff;
  font-size: clamp(1.5rem, 3vw, 2.2rem);
  line-height: 1.2;
}

.hero p {
  margin: 0.75rem 0 1.25rem;
  color: #e2e8f0;
  font-size: 1rem;
  line-height: 1.5;
}

.hero-actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.cta-primary {
  background: #ffffff;
  color: var(--primary);
  font-weight: 600;
  padding: 0.65rem 1.2rem;
  border-radius: var(--radius-sm);
}

.cta-primary:hover {
  background: #f0fdfa;
  text-decoration: none;
}

.cta-secondary {
  border: 1px solid rgba(255, 255, 255, 0.45);
  color: #ffffff;
  font-weight: 500;
  padding: 0.65rem 1.2rem;
  border-radius: var(--radius-sm);
}

.cta-secondary:hover {
  background: rgba(255, 255, 255, 0.12);
  text-decoration: none;
}

.buscador {
  display: grid;
  grid-template-columns: minmax(200px, 1fr) minmax(160px, 220px) auto;
  gap: 0.65rem;
  margin-bottom: 1.5rem;
}

.buscador-btns {
  display: flex;
  gap: 0.5rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

@media (max-width: 760px) {
  .hero {
    padding: 1.5rem 1.25rem;
  }

  .buscador {
    grid-template-columns: 1fr;
  }

  .buscador-btns button {
    flex: 1;
  }
}
</style>
