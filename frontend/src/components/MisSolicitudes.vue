<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiSolicitudes } from '../api'
import EstadoBadge from './EstadoBadge.vue'

const solicitudes = ref([])
const cargando = ref(true)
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

onMounted(async () => {
  try {
    const { data } = await apiSolicitudes.get('/solicitudes/enviadas')
    solicitudes.value = data
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudieron cargar tus solicitudes'
  } finally {
    cargando.value = false
  }
})

const filtradas = computed(() => {
  const txt = busqueda.value.trim().toLowerCase()
  return solicitudes.value.filter((s) => {
    if (filtroEstado.value !== 'todas' && s.estado !== filtroEstado.value) return false
    if (!txt) return true
    return (
      s.profesional_nombre?.toLowerCase().includes(txt) ||
      s.oficio?.toLowerCase().includes(txt) ||
      s.mensaje?.toLowerCase().includes(txt)
    )
  })
})

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="section-head">
    <div>
      <h2>Mis solicitudes</h2>
      <p>Seguimiento de los servicios que has solicitado</p>
    </div>
  </div>

  <div v-if="solicitudes.length" class="filtros">
    <input
      v-model="busqueda"
      class="search-input"
      placeholder="Buscar por profesional, oficio o mensaje..."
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

  <div v-if="cargando" class="skeleton-grid">
    <div v-for="n in 4" :key="n" class="skeleton-card"></div>
  </div>

  <div v-else-if="!solicitudes.length && !error" class="empty-state">
    Todavía no has solicitado ningún servicio.
  </div>

  <div v-else-if="!filtradas.length" class="empty-state">
    No hay solicitudes que coincidan con ese filtro.
  </div>

  <div v-else class="lista">
    <article v-for="s in filtradas" :key="s.id" class="card item">
      <div class="fila">
        <div>
          <h4>{{ s.profesional_nombre }}</h4>
          <p class="sub">{{ s.oficio }} · {{ fecha(s.creado_en) }}</p>
        </div>
        <EstadoBadge :estado="s.estado" />
      </div>
      <p v-if="s.mensaje" class="mensaje">{{ s.mensaje }}</p>
    </article>
  </div>
</template>

<style scoped>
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
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 1rem;
}

.item {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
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
</style>
