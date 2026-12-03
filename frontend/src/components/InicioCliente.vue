<script setup>
import { ref, onMounted } from 'vue'
import { apiProfesionales, apiSolicitudes } from '../api'
import { useAuthStore } from '../stores/auth'
import TarjetaProfesional from './TarjetaProfesional.vue'

const auth = useAuthStore()

const oficios = ref([])
const recomendados = ref([])
const resultados = ref([])
const q = ref('')
const zona = ref('')
const oficio = ref('')
const buscado = ref(false)
const cargando = ref(true)
const buscando = ref(false)
const error = ref('')
const mensaje = ref('')

const solicitando = ref(null)
const textoSolicitud = ref('')
const enviando = ref(false)

onMounted(async () => {
  const [of, todos] = await Promise.allSettled([
    apiProfesionales.get('/oficios'),
    apiProfesionales.get('/profesionales'),
  ])
  if (of.status === 'fulfilled') oficios.value = of.value.data
  if (todos.status === 'fulfilled') {
    recomendados.value = [...todos.value.data].reverse().slice(0, 8)
  }
  if (of.status === 'rejected' && todos.status === 'rejected') {
    error.value = 'No se pudo conectar con el servicio de profesionales'
  }
  cargando.value = false
})

async function buscar() {
  error.value = ''
  mensaje.value = ''
  buscando.value = true
  const params = {}
  if (q.value.trim()) params.q = q.value.trim()
  if (zona.value.trim()) params.zona = zona.value.trim()
  if (oficio.value) params.oficio = oficio.value
  try {
    const { data } = await apiProfesionales.get('/profesionales', { params })
    resultados.value = data
    buscado.value = true
  } catch {
    error.value = 'No se pudo realizar la búsqueda'
  } finally {
    buscando.value = false
  }
}

function seleccionarOficio(nombre) {
  oficio.value = oficio.value === nombre ? '' : nombre
  if (!oficio.value && !q.value.trim() && !zona.value.trim()) {
    limpiar()
  } else {
    buscar()
  }
}

function limpiar() {
  q.value = ''
  zona.value = ''
  oficio.value = ''
  resultados.value = []
  buscado.value = false
}

function abrirSolicitud(p) {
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
    mensaje.value = `Solicitud enviada a ${nombre}. Puedes seguirla en "Mis solicitudes".`
    cerrarSolicitud()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo enviar la solicitud'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="section-head">
    <div>
      <h2>¿Qué servicio necesitas?</h2>
      <p>Encuentra especialistas de confianza por oficio, nombre o zona en Oaxaca</p>
    </div>
  </div>

  <form class="card buscador" @submit.prevent="buscar">
    <input v-model="q" placeholder="Oficio, nombre o descripción (ej. plomería)" />
    <input v-model="zona" placeholder="Zona (ej. Centro)" />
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
      :class="{ active: oficio === '' && !buscado }"
      @click="limpiar"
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

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <p v-if="mensaje" class="alert alert-success">{{ mensaje }}</p>

  <div v-if="cargando || buscando" class="skeleton-grid">
    <div v-for="n in 6" :key="n" class="skeleton-card"></div>
  </div>

  <template v-else-if="buscado">
    <h3 class="subtitulo">Resultados ({{ resultados.length }})</h3>
    <div v-if="!resultados.length" class="empty-state">
      No encontramos profesionales con esa búsqueda.
    </div>
    <div class="grid">
      <TarjetaProfesional v-for="p in resultados" :key="p.id" :profesional="p">
        <button
          v-if="p.usuario_id && p.usuario_id !== auth.usuario?.id"
          type="button"
          @click="abrirSolicitud(p)"
        >
          Solicitar servicio
        </button>
      </TarjetaProfesional>
    </div>
  </template>

  <template v-else>
    <h3 class="subtitulo">Recomendados para ti</h3>
    <div v-if="!recomendados.length && !error" class="empty-state">
      Aún no hay profesionales registrados.
    </div>
    <div class="grid">
      <TarjetaProfesional v-for="p in recomendados" :key="p.id" :profesional="p">
        <button
          v-if="p.usuario_id && p.usuario_id !== auth.usuario?.id"
          type="button"
          @click="abrirSolicitud(p)"
        >
          Solicitar servicio
        </button>
      </TarjetaProfesional>
    </div>
  </template>

  <div v-if="solicitando" class="modal-backdrop" @click.self="cerrarSolicitud">
    <form class="modal-card" @submit.prevent="enviarSolicitud">
      <div class="modal-head">
        <div>
          <h3>Solicitar servicio</h3>
          <p class="sub">
            {{ solicitando.nombre }} · {{ solicitando.oficio }} ({{ solicitando.zona }})
          </p>
        </div>
        <button type="button" class="modal-close" @click="cerrarSolicitud">✕</button>
      </div>

      <textarea
        v-model="textoSolicitud"
        rows="4"
        placeholder="Cuéntale qué necesitas, tu dirección aproximada o disponibilidad (opcional)"
      ></textarea>

      <div class="acciones">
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
.buscador {
  display: grid;
  grid-template-columns: minmax(190px, 1.3fr) minmax(140px, 1fr) minmax(150px, 200px) auto;
  gap: 0.65rem;
  margin-bottom: 1rem;
}

.buscador-btns {
  display: flex;
  gap: 0.5rem;
}

.sub {
  margin: 0.25rem 0 0;
  color: var(--text-muted);
  font-size: 0.88rem;
}

.acciones {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.subtitulo {
  margin: 0 0 0.85rem;
  font-size: 1.08rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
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
  .buscador {
    grid-template-columns: 1fr;
  }

  .buscador-btns button {
    flex: 1;
  }
}
</style>
