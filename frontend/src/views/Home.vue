<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { apiProfesionales, apiSolicitudes } from '../api'
import { useAuthStore } from '../stores/auth'
import TarjetaProfesional from '../components/TarjetaProfesional.vue'

const auth = useAuthStore()
const router = useRouter()

const profesionales = ref([])
const oficios = ref([])
const q = ref('')
const oficio = ref('')
const zona = ref('')
const cargando = ref(true)
const buscando = ref(false)
const error = ref('')
const mensaje = ref('')

const solicitando = ref(null)
const textoSolicitud = ref('')
const enviando = ref(false)

async function cargar(params = {}) {
  error.value = ''
  buscando.value = true
  try {
    const { data } = await apiProfesionales.get('/profesionales', { params })
    profesionales.value = data
  } catch {
    error.value = 'No se pudo conectar con el servicio de profesionales'
  } finally {
    cargando.value = false
    buscando.value = false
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
  cargando.value = false
})

function buscar() {
  const params = {}
  if (q.value.trim()) params.q = q.value.trim()
  if (oficio.value) params.oficio = oficio.value
  if (zona.value.trim()) params.zona = zona.value.trim()
  cargar(params)
}

function seleccionarOficio(nombre) {
  oficio.value = oficio.value === nombre ? '' : nombre
  buscar()
}

function limpiar() {
  q.value = ''
  oficio.value = ''
  zona.value = ''
  cargar()
}

function abrirSolicitud(p) {
  if (!auth.logueado) {
    router.push('/login')
    return
  }
  solicitando.value = p
  textoSolicitud.value = ''
  mensaje.value = ''
  error.value = ''
}

function cerrarSolicitud() {
  solicitando.value = null
  textoSolicitud.value = ''
}

async function enviarSolicitud() {
  if (!solicitando.value) return
  error.value = ''
  enviando.value = true
  const nombre = solicitando.value.nombre
  try {
    await apiSolicitudes.post('/solicitudes', {
      publicacion_id: solicitando.value.id,
      profesional_usuario_id: solicitando.value.usuario_id,
      profesional_nombre: solicitando.value.nombre,
      oficio: solicitando.value.oficio,
      mensaje: textoSolicitud.value,
    })
    mensaje.value = `Solicitud enviada a ${nombre}. Puedes verla en tu Dashboard → Mis solicitudes.`
    cerrarSolicitud()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo enviar la solicitud'
  } finally {
    enviando.value = false
  }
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
    <input v-model="q" placeholder="Buscar por oficio, nombre o descripción..." />
    <input v-model="zona" placeholder="Zona o colonia (ej. Centro)" />
    <select v-model="oficio" @change="buscar">
      <option value="">Todos los oficios</option>
      <option v-for="o in oficios" :key="o.id" :value="o.nombre">{{ o.nombre }}</option>
    </select>
    <div class="buscador-btns">
      <button type="submit" :disabled="buscando">
        {{ buscando ? 'Buscando...' : 'Buscar' }}
      </button>
      <button type="button" class="btn-secondary" @click="limpiar">Limpiar</button>
    </div>
  </form>

  <div v-if="oficios.length" class="chips">
    <button
      type="button"
      class="chip"
      :class="{ active: oficio === '' }"
      @click="oficio = ''; buscar()"
    >
      Todos
    </button>
    <button
      v-for="o in oficios"
      :key="o.id"
      type="button"
      class="chip"
      :class="{ active: oficio === o.nombre }"
      @click="seleccionarOficio(o.nombre)"
    >
      {{ o.nombre }}
    </button>
  </div>

  <div class="section-head">
    <div>
      <h2>Profesionales disponibles ({{ profesionales.length }})</h2>
      <p>Explora el directorio o solicita un servicio directamente</p>
    </div>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <p v-if="mensaje" class="alert alert-success">{{ mensaje }}</p>

  <div v-if="cargando" class="skeleton-grid">
    <div v-for="n in 6" :key="n" class="skeleton-card"></div>
  </div>

  <div v-else-if="!profesionales.length" class="empty-state">
    No se encontraron profesionales con esos criterios.
  </div>

  <div v-else class="grid">
    <TarjetaProfesional v-for="p in profesionales" :key="p.id" :profesional="p">
      <button
        v-if="p.usuario_id && p.usuario_id !== auth.usuario?.id"
        type="button"
        @click="abrirSolicitud(p)"
      >
        {{ auth.logueado ? 'Solicitar servicio' : 'Inicia sesión para solicitar' }}
      </button>
    </TarjetaProfesional>
  </div>

  <div v-if="solicitando" class="modal-backdrop" @click.self="cerrarSolicitud">
    <form class="modal-card" @submit.prevent="enviarSolicitud">
      <div class="modal-head">
        <div>
          <h3>Solicitar servicio</h3>
          <p class="modal-sub">
            {{ solicitando.nombre }} · {{ solicitando.oficio }} ({{ solicitando.zona }})
          </p>
        </div>
        <button type="button" class="modal-close" @click="cerrarSolicitud">✕</button>
      </div>

      <textarea
        v-model="textoSolicitud"
        rows="4"
        placeholder="Describe qué necesitas, dirección aproximada o disponibilidad..."
      ></textarea>

      <div class="modal-actions">
        <button type="submit" :disabled="enviando">
          {{ enviando ? 'Enviando...' : 'Enviar solicitud' }}
        </button>
        <button type="button" class="btn-secondary" :disabled="enviando" @click="cerrarSolicitud">
          Cancelar
        </button>
      </div>
    </form>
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
  grid-template-columns: minmax(200px, 1.4fr) minmax(150px, 1fr) minmax(160px, 210px) auto;
  gap: 0.65rem;
  margin-bottom: 1rem;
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

.modal-sub {
  margin: 0.25rem 0 0;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

@media (max-width: 960px) {
  .buscador {
    grid-template-columns: 1fr 1fr;
  }

  .buscador-btns {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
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
