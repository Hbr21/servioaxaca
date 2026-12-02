<script setup>
import { ref, onMounted } from 'vue'
import { apiSolicitudes } from '../api'
import EstadoBadge from './EstadoBadge.vue'

const solicitudes = ref([])
const error = ref('')

onMounted(async () => {
  try {
    const { data } = await apiSolicitudes.get('/solicitudes/enviadas')
    solicitudes.value = data
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudieron cargar tus solicitudes'
  }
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

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <div v-if="!solicitudes.length && !error" class="empty-state">
    Todavía no has solicitado ningún servicio.
  </div>

  <div class="lista">
    <article v-for="s in solicitudes" :key="s.id" class="card item">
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
