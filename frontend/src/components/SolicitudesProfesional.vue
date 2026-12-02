<script setup>
import { ref, onMounted } from 'vue'
import { apiSolicitudes } from '../api'
import EstadoBadge from './EstadoBadge.vue'

const solicitudes = ref([])
const error = ref('')

async function cargar() {
  try {
    const { data } = await apiSolicitudes.get('/solicitudes/recibidas')
    solicitudes.value = data
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudieron cargar las solicitudes'
  }
}

onMounted(cargar)

async function cambiar(s, estado) {
  error.value = ''
  try {
    await apiSolicitudes.patch(`/solicitudes/${s.id}/estado`, { estado })
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo actualizar la solicitud'
  }
}

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="section-head">
    <div>
      <h2>Solicitudes recibidas</h2>
      <p>Responde a los clientes interesados en tus servicios</p>
    </div>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <div v-if="!solicitudes.length && !error" class="empty-state">
    Aún no tienes solicitudes recibidas.
  </div>

  <div class="lista">
    <article v-for="s in solicitudes" :key="s.id" class="card item">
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
          <button type="button" class="btn-success" @click="cambiar(s, 'aceptada')">Aceptar</button>
          <button type="button" class="btn-danger" @click="cambiar(s, 'rechazada')">Rechazar</button>
        </template>
        <button
          v-else-if="s.estado === 'aceptada'"
          type="button"
          @click="cambiar(s, 'completada')"
        >
          Marcar como completada
        </button>
      </div>
    </article>
  </div>
</template>

<style scoped>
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
