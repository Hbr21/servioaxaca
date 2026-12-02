<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiProfesionales, apiSolicitudes } from '../api'

defineEmits(['ir'])

const mias = ref([])
const recibidas = ref([])
const clientes = ref([])

onMounted(async () => {
  const [m, r, c] = await Promise.allSettled([
    apiProfesionales.get('/profesionales/mios'),
    apiSolicitudes.get('/solicitudes/recibidas'),
    apiSolicitudes.get('/clientes'),
  ])
  if (m.status === 'fulfilled') mias.value = m.value.data
  if (r.status === 'fulfilled') recibidas.value = r.value.data
  if (c.status === 'fulfilled') clientes.value = c.value.data
})

const pendientes = computed(() => recibidas.value.filter((s) => s.estado === 'pendiente').length)
const completadas = computed(() => recibidas.value.filter((s) => s.estado === 'completada').length)
</script>

<template>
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
      <strong class="kpi-value">{{ mias.length }}</strong>
    </div>
    <div class="card kpi kpi-amber">
      <span class="kpi-label">Solicitudes pendientes</span>
      <strong class="kpi-value">{{ pendientes }}</strong>
    </div>
    <div class="card kpi kpi-indigo">
      <span class="kpi-label">Clientes atendidos</span>
      <strong class="kpi-value">{{ clientes.length }}</strong>
    </div>
    <div class="card kpi kpi-green">
      <span class="kpi-label">Trabajos completados</span>
      <strong class="kpi-value">{{ completadas }}</strong>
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
      <button type="button" class="quick-item" @click="$emit('ir', 'clientes')">
        <strong>👥 Ver mis clientes</strong>
        <span>Consulta el historial de personas que te han contratado</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.acciones {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.contadores {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 1rem;
  margin-bottom: 1.25rem;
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

.quick-panel h3 {
  font-size: 1.05rem;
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
