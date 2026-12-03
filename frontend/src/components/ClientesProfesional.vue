<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiSolicitudes } from '../api'

const clientes = ref([])
const cargando = ref(true)
const busqueda = ref('')
const error = ref('')

onMounted(async () => {
  try {
    const { data } = await apiSolicitudes.get('/clientes')
    clientes.value = data
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudieron cargar tus clientes'
  } finally {
    cargando.value = false
  }
})

const filtrados = computed(() => {
  const txt = busqueda.value.trim().toLowerCase()
  if (!txt) return clientes.value
  return clientes.value.filter((c) => c.cliente_nombre?.toLowerCase().includes(txt))
})

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="clientes-wrap">
    <div class="section-head">
      <div>
        <h2>Mis clientes</h2>
        <p>Personas cuyas solicitudes has aceptado o completado</p>
      </div>
    </div>

    <div v-if="clientes.length" class="search-bar">
      <input v-model="busqueda" placeholder="Buscar cliente por nombre..." />
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>

    <div v-if="cargando" class="skeleton-grid">
      <div v-for="n in 4" :key="n" class="skeleton-card"></div>
    </div>

    <div v-else-if="clientes.length && !filtrados.length" class="empty-state">
      No se encontraron clientes con "{{ busqueda }}".
    </div>

    <div v-else-if="filtrados.length" class="lista">
      <article v-for="c in filtrados" :key="c.cliente_id" class="card item">
        <div class="cliente-top">
          <div class="avatar">{{ (c.cliente_nombre || 'C')[0].toUpperCase() }}</div>
          <div>
            <h4>{{ c.cliente_nombre }}</h4>
            <p class="meta">
              {{ c.trabajos }} {{ c.trabajos === 1 ? 'trabajo' : 'trabajos' }} · última solicitud:
              {{ fecha(c.ultima_solicitud) }}
            </p>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.search-bar {
  max-width: 360px;
  margin-bottom: 1.15rem;
}

.lista {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.cliente-top {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.cliente-top h4 {
  font-size: 1rem;
}

.meta {
  margin: 0.2rem 0 0;
  font-size: 0.86rem;
  color: var(--text-muted);
}
</style>
