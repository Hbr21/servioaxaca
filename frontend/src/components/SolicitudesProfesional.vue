<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiSolicitudes } from '../api'
import EstadoBadge from './EstadoBadge.vue'

const emit = defineEmits(['actualizado'])

const solicitudes = ref([])
const cargando = ref(true)
const actualizandoId = ref(null)
const error = ref('')
const busqueda = ref('')
const filtroEstado = ref('todas')

const estados = [
  { id: 'todas', label: 'Todas' },
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'aceptada', label: 'Aceptadas' },
  { id: 'completada', label: 'Completadas' },
  { id: 'rechazada', label: 'Rechazadas' },
]

async function cargar() {
  if (!solicitudes.value.length) cargando.value = true
  error.value = ''
  try {
    const { data } = await apiSolicitudes.get('/solicitudes/recibidas')
    solicitudes.value = Array.isArray(data) ? data : []
    emit('actualizado')
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudieron cargar las solicitudes'
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)

const filtradas = computed(() => {
  const txt = busqueda.value.trim().toLowerCase()
  return solicitudes.value.filter((s) => {
    if (filtroEstado.value !== 'todas' && s.estado !== filtroEstado.value) return false
    if (!txt) return true
    return (
      s.cliente_nombre?.toLowerCase().includes(txt) ||
      s.oficio?.toLowerCase().includes(txt) ||
      s.mensaje?.toLowerCase().includes(txt)
    )
  })
})

async function cambiar(s, estado) {
  error.value = ''
  actualizandoId.value = s.id
  try {
    await apiSolicitudes.patch(`/solicitudes/${s.id}/estado`, { estado })
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo actualizar la solicitud'
  } finally {
    actualizandoId.value = null
  }
}

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="solicitudes-wrap">
    <div class="section-head">
      <div>
        <h2>Solicitudes recibidas</h2>
        <p>Responde a los clientes interesados en tus servicios</p>
      </div>
      <button type="button" class="btn-secondary" :disabled="cargando" @click="cargar">
        ↻ Actualizar
      </button>
    </div>

    <div v-if="solicitudes.length" class="filtros">
      <input
        v-model="busqueda"
        class="search-input"
        placeholder="Buscar por cliente, oficio o mensaje..."
      />
      <div class="chips" style="margin-bottom: 0">
        <button
          v-for="e in estados"
          :key="e.id"
          type="button"
          class="chip"
          :class="{ active: filtroEstado === e.id }"
          @click="filtroEstado = e.id"
        >
          {{ e.label }}
        </button>
      </div>
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>

    <p v-if="cargando" class="loading-txt">Cargando solicitudes...</p>

    <div v-else-if="!solicitudes.length && !error" class="empty-state">
      Aún no tienes solicitudes recibidas.
    </div>

    <div v-else-if="!filtradas.length" class="empty-state">
      No hay solicitudes que coincidan con ese filtro.
    </div>

    <div v-else class="lista">
      <article v-for="s in filtradas" :key="s.id" class="card item">
        <div class="fila">
          <div>
            <h4>{{ s.cliente_nombre }}</h4>
            <p class="sub">{{ s.oficio }} · {{ fecha(s.creado_en) }}</p>
          </div>
          <EstadoBadge :estado="s.estado" />
        </div>

        <p v-if="s.mensaje" class="mensaje">{{ s.mensaje }}</p>

        <div v-if="s.estado === 'pendiente' || s.estado === 'aceptada'" class="acciones">
          <template v-if="s.estado === 'pendiente'">
            <button
              type="button"
              class="btn-success"
              :disabled="actualizandoId === s.id"
              @click="cambiar(s, 'aceptada')"
            >
              Aceptar
            </button>
            <button
              type="button"
              class="btn-danger"
              :disabled="actualizandoId === s.id"
              @click="cambiar(s, 'rechazada')"
            >
              Rechazar
            </button>
          </template>
          <button
            v-else-if="s.estado === 'aceptada'"
            type="button"
            :disabled="actualizandoId === s.id"
            @click="cambiar(s, 'completada')"
          >
            Marcar como completada
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.loading-txt {
  color: var(--text-muted);
  margin: 0.5rem 0;
}

.filtros {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.search-input {
  max-width: 420px;
}

.lista {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.item {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.fila {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.fila h4 {
  font-size: 1rem;
}

.sub {
  margin: 0.2rem 0 0;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.mensaje {
  margin: 0;
  padding: 0.65rem 0.8rem;
  background: var(--surface-alt);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  font-size: 0.9rem;
  line-height: 1.45;
}

.acciones {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-top: auto;
}
</style>
