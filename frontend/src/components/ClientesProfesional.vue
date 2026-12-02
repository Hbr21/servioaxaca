<script setup>
import { ref, onMounted } from 'vue'
import { apiSolicitudes } from '../api'

const clientes = ref([])
const error = ref('')

onMounted(async () => {
  try {
    const { data } = await apiSolicitudes.get('/clientes')
    clientes.value = data
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudieron cargar tus clientes'
  }
})

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="section-head">
    <div>
      <h2>Mis clientes</h2>
      <p>Personas cuyas solicitudes has aceptado o completado</p>
    </div>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <div v-if="!clientes.length && !error" class="empty-state">
    Aquí aparecerán los clientes cuyas solicitudes aceptes.
  </div>

  <div class="lista">
    <article v-for="c in clientes" :key="c.cliente_id" class="card item">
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
</template>

<style scoped>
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
