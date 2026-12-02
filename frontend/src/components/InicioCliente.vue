<script setup>
import { ref, onMounted } from 'vue'
import { apiProfesionales, apiSolicitudes } from '../api'
import TarjetaProfesional from './TarjetaProfesional.vue'

const oficios = ref([])
const recomendados = ref([])
const resultados = ref([])
const q = ref('')
const oficio = ref('')
const buscado = ref(false)
const error = ref('')
const mensaje = ref('')

const solicitando = ref(null)
const textoSolicitud = ref('')

onMounted(async () => {
  const [of, todos] = await Promise.allSettled([
    apiProfesionales.get('/oficios'),
    apiProfesionales.get('/profesionales'),
  ])
  if (of.status === 'fulfilled') oficios.value = of.value.data
  if (todos.status === 'fulfilled') {
    recomendados.value = [...todos.value.data].reverse().slice(0, 6)
  }
  if (of.status === 'rejected' && todos.status === 'rejected') {
    error.value = 'No se pudo conectar con el servicio de profesionales'
  }
})

async function buscar() {
  error.value = ''
  mensaje.value = ''
  const params = {}
  if (q.value.trim()) params.q = q.value.trim()
  if (oficio.value) params.oficio = oficio.value
  try {
    const { data } = await apiProfesionales.get('/profesionales', { params })
    resultados.value = data
    buscado.value = true
  } catch {
    error.value = 'No se pudo realizar la búsqueda'
  }
}

function limpiar() {
  q.value = ''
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
  error.value = ''
  const nombre = solicitando.value.nombre
  try {
    await apiSolicitudes.post('/solicitudes', {
      publicacion_id: solicitando.value.id,
      mensaje: textoSolicitud.value,
    })
    mensaje.value = `Solicitud enviada a ${nombre}. Puedes seguirla en "Mis solicitudes".`
    cerrarSolicitud()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo enviar la solicitud'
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
    <input v-model="q" placeholder="Oficio, nombre o zona (ej. plomería)" />
    <select v-model="oficio">
      <option value="">Todos los oficios</option>
      <option v-for="o in oficios" :key="o.id" :value="o.nombre">{{ o.nombre }}</option>
    </select>
    <div class="buscador-btns">
      <button type="submit">Buscar</button>
      <button type="button" class="btn-secondary" @click="limpiar">Limpiar</button>
    </div>
  </form>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <p v-if="mensaje" class="alert alert-success">{{ mensaje }}</p>

  <form v-if="solicitando" class="card solicitud" @submit.prevent="enviarSolicitud">
    <h3>Solicitar servicio a {{ solicitando.nombre }}</h3>
    <p class="sub">{{ solicitando.oficio }} · {{ solicitando.zona }}</p>
    <textarea
      v-model="textoSolicitud"
      rows="3"
      placeholder="Cuéntale qué necesitas (opcional)"
    ></textarea>
    <div class="acciones">
      <button type="submit">Enviar solicitud</button>
      <button type="button" class="btn-secondary" @click="cerrarSolicitud">Cancelar</button>
    </div>
  </form>

  <template v-if="buscado">
    <h3 class="subtitulo">Resultados ({{ resultados.length }})</h3>
    <div v-if="!resultados.length" class="empty-state">
      No encontramos profesionales con esa búsqueda.
    </div>
    <div class="grid">
      <TarjetaProfesional v-for="p in resultados" :key="p.id" :profesional="p">
        <button v-if="p.usuario_id" type="button" @click="abrirSolicitud(p)">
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
        <button v-if="p.usuario_id" type="button" @click="abrirSolicitud(p)">
          Solicitar servicio
        </button>
      </TarjetaProfesional>
    </div>
  </template>
</template>

<style scoped>
.buscador {
  display: grid;
  grid-template-columns: minmax(200px, 1fr) minmax(160px, 220px) auto;
  gap: 0.65rem;
  margin-bottom: 1.25rem;
}

.buscador-btns {
  display: flex;
  gap: 0.5rem;
}

.solicitud {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  max-width: 560px;
  margin-bottom: 1.25rem;
  border-left: 4px solid var(--primary);
}

.sub {
  margin: 0;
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

@media (max-width: 760px) {
  .buscador {
    grid-template-columns: 1fr;
  }

  .buscador-btns button {
    flex: 1;
  }
}
</style>
