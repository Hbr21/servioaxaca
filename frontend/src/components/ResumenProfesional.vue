<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiProfesionales, apiSolicitudes } from '../api'
import EstadoBadge from './EstadoBadge.vue'

const emit = defineEmits(['ir', 'actualizado'])

const mias = ref([])
const recibidas = ref([])
const clientes = ref([])
const cargando = ref(true)
const actualizandoId = ref(null)
const error = ref('')

async function cargar() {
  error.value = ''
  const [m, r, c] = await Promise.allSettled([
    apiProfesionales.get('/profesionales/mios'),
    apiSolicitudes.get('/solicitudes/recibidas'),
    apiSolicitudes.get('/clientes'),
  ])
  if (m.status === 'fulfilled') mias.value = m.value.data
  if (r.status === 'fulfilled') {
    recibidas.value = r.value.data
  } else {
    error.value = r.reason?.response?.data?.error || 'No se pudieron cargar las solicitudes'
  }
  if (c.status === 'fulfilled') clientes.value = c.value.data
  cargando.value = false
}

onMounted(cargar)

const pendientes = computed(() => recibidas.value.filter((s) => s.estado === 'pendiente').length)
const completadas = computed(() => recibidas.value.filter((s) => s.estado === 'completada').length)
const recientes = computed(() => recibidas.value.slice(0, 5))

async function responder(s, estado) {
  error.value = ''
  actualizandoId.value = s.id
  try {
    await apiSolicitudes.patch(`/solicitudes/${s.id}/estado`, { estado })
    await cargar()
    emit('actualizado')
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo actualizar la solicitud'
  } finally {
    actualizandoId.value = null
  }
}

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="resumen-wrap">
    <div class="section-head">
      <div>
        <h2>Resumen general</h2>
        <p>Actividad reciente de tus servicios y solicitudes</p>
      </div>
      <div class="acciones">
        <button type="button" @click="$emit('ir', 'publicaciones')">+ Nueva publicación</button>
        <button type="button" class="btn-secondary" @click="$emit('ir', 'recibidas')">
          Ver solicitudes
        </button>
      </div>
    </div>

    <div class="contadores">
      <div class="card kpi kpi-teal">
        <span class="kpi-label">Publicaciones activas</span>
        <strong class="kpi-value">{{ cargando ? '...' : mias.length }}</strong>
      </div>
      <div class="card kpi kpi-amber">
        <span class="kpi-label">Solicitudes pendientes</span>
        <strong class="kpi-value">{{ cargando ? '...' : pendientes }}</strong>
      </div>
      <div class="card kpi kpi-indigo">
        <span class="kpi-label">Clientes atendidos</span>
        <strong class="kpi-value">{{ cargando ? '...' : clientes.length }}</strong>
      </div>
      <div class="card kpi kpi-green">
        <span class="kpi-label">Trabajos completados</span>
        <strong class="kpi-value">{{ cargando ? '...' : completadas }}</strong>
      </div>
    </div>

    <div class="card recientes-panel">
      <div class="recientes-head">
        <h3>Últimas solicitudes recibidas</h3>
        <div class="acciones">
          <button type="button" class="btn-secondary btn-sm" @click="cargar">↻ Actualizar</button>
          <button type="button" class="btn-secondary btn-sm" @click="$emit('ir', 'recibidas')">
            Ver todas ({{ recibidas.length }})
          </button>
        </div>
      </div>

      <p v-if="error" class="alert alert-error">{{ error }}</p>
      <p v-else-if="cargando" class="muted-txt">Cargando solicitudes...</p>
      <p v-else-if="!recientes.length" class="muted-txt">
        Aún no tienes solicitudes recibidas de clientes.
      </p>

      <div v-else class="recientes-lista">
        <div v-for="s in recientes" :key="s.id" class="reciente-item">
          <div class="reciente-info">
            <div class="reciente-top">
              <strong>{{ s.cliente_nombre }}</strong>
              <EstadoBadge :estado="s.estado" />
            </div>
            <span class="reciente-sub">{{ s.oficio }} · {{ fecha(s.creado_en) }}</span>
            <p v-if="s.mensaje" class="reciente-msg">{{ s.mensaje }}</p>
          </div>
          <div class="reciente-btns">
            <template v-if="s.estado === 'pendiente'">
              <button
                type="button"
                class="btn-success btn-sm"
                :disabled="actualizandoId === s.id"
                @click="responder(s, 'aceptada')"
              >
                Aceptar
              </button>
              <button
                type="button"
                class="btn-danger btn-sm"
                :disabled="actualizandoId === s.id"
                @click="responder(s, 'rechazada')"
              >
                Rechazar
              </button>
            </template>
            <button
              v-else-if="s.estado === 'aceptada'"
              type="button"
              class="btn-sm"
              :disabled="actualizandoId === s.id"
              @click="responder(s, 'completada')"
            >
              Completada
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card quick-panel">
      <h3>Accesos rápidos</h3>
      <p>Administra tu catálogo de servicios o responde solicitudes nuevas en un clic.</p>
      <div class="quick-grid">
        <button type="button" class="quick-item" @click="$emit('ir', 'publicaciones')">
          <strong>🛠️ Gestionar publicaciones</strong>
          <span>Crea o actualiza tus oficios y zonas de atención</span>
        </button>
        <button type="button" class="quick-item" @click="$emit('ir', 'recibidas')">
          <strong>📩 Revisar solicitudes</strong>
          <span>Acepta, rechaza o marca trabajos completados</span>
        </button>
        <button type="button" class="quick-item" @click="$emit('ir', 'perfil')">
          <strong>👤 Editar mi perfil</strong>
          <span>Agrega tu oficio, teléfono y fotos de trabajos</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.resumen-wrap {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.resumen-wrap .section-head {
  margin-bottom: 0;
}

.acciones {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.contadores {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 1rem;
}

.kpi {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  border-top: 3px solid var(--primary);
}

.kpi-amber {
  border-top-color: #d97706;
}

.kpi-indigo {
  border-top-color: #4f46e5;
}

.kpi-green {
  border-top-color: #16a34a;
}

.kpi-label {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-weight: 500;
}

.kpi-value {
  font-size: 2rem;
  line-height: 1.1;
  color: var(--text);
}

.recientes-panel {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.recientes-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.recientes-head h3,
.quick-panel h3 {
  font-size: 1.05rem;
}

.muted-txt {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.92rem;
}

.btn-sm {
  padding: 0.38rem 0.75rem;
  font-size: 0.85rem;
}

.recientes-lista {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.reciente-item {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.85rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.reciente-info {
  flex: 1;
  min-width: 200px;
}

.reciente-top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.reciente-sub {
  display: block;
  font-size: 0.82rem;
  color: var(--text-muted);
  margin-top: 0.15rem;
}

.reciente-msg {
  margin: 0.4rem 0 0;
  font-size: 0.88rem;
  color: var(--text);
}

.reciente-btns {
  display: flex;
  gap: 0.4rem;
}

.quick-panel p {
  margin: 0.3rem 0 1rem;
  color: var(--text-muted);
  font-size: 0.92rem;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.85rem;
}

.quick-item {
  background: var(--surface-alt);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.9rem 1rem;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 0.25rem;
}

.quick-item:hover {
  background: var(--primary-soft);
  border-color: #99f6e4;
}

.quick-item span {
  font-size: 0.84rem;
  font-weight: 400;
  color: var(--text-muted);
}
</style>
