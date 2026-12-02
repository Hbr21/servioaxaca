<script setup>
import { ref, onMounted } from 'vue'
import { apiProfesionales } from '../api'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()

const publicaciones = ref([])
const oficios = ref([])
const editandoId = ref(null)
const error = ref('')
const mensaje = ref('')

const form = ref({
  nombre: auth.usuario?.nombre || '',
  oficio: '',
  zona: '',
  telefono: '',
  descripcion: '',
})

async function cargar() {
  error.value = ''
  const [mias, ofs] = await Promise.allSettled([
    apiProfesionales.get('/profesionales/mios'),
    apiProfesionales.get('/oficios'),
  ])
  if (mias.status === 'fulfilled') {
    publicaciones.value = mias.value.data
  } else {
    error.value = mias.reason?.response?.data?.error || 'No se pudieron cargar tus publicaciones'
  }
  if (ofs.status === 'fulfilled') {
    oficios.value = ofs.value.data
  }
}

onMounted(cargar)

function limpiarForm() {
  editandoId.value = null
  form.value = {
    nombre: auth.usuario?.nombre || '',
    oficio: '',
    zona: '',
    telefono: '',
    descripcion: '',
  }
}

function editar(p) {
  error.value = ''
  mensaje.value = ''
  editandoId.value = p.id
  form.value = {
    nombre: p.nombre || '',
    oficio: p.oficio || '',
    zona: p.zona || '',
    telefono: p.telefono || '',
    descripcion: p.descripcion || '',
  }
}

async function guardar() {
  error.value = ''
  mensaje.value = ''
  const payload = {
    nombre: form.value.nombre.trim(),
    oficio: form.value.oficio.trim(),
    zona: form.value.zona.trim(),
    telefono: form.value.telefono.trim() || null,
    descripcion: form.value.descripcion.trim() || null,
  }
  try {
    if (editandoId.value) {
      await apiProfesionales.put(`/profesionales/${editandoId.value}`, payload)
      mensaje.value = 'Publicación actualizada.'
    } else {
      await apiProfesionales.post('/profesionales', payload)
      mensaje.value = 'Publicación creada.'
    }
    limpiarForm()
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo guardar la publicación'
  }
}

async function eliminar(id) {
  error.value = ''
  mensaje.value = ''
  try {
    await apiProfesionales.delete(`/profesionales/${id}`)
    if (editandoId.value === id) limpiarForm()
    mensaje.value = 'Publicación eliminada.'
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo eliminar la publicación'
  }
}
</script>

<template>
  <div class="section-head">
    <div>
      <h2>Mis publicaciones</h2>
      <p>Crea y administra los servicios que ofreces a tus clientes</p>
    </div>
  </div>

  <p v-if="error" class="alert alert-error">{{ error }}</p>
  <p v-if="mensaje" class="alert alert-success">{{ mensaje }}</p>

  <div class="pub-layout">
    <form class="card formulario" @submit.prevent="guardar">
      <h3>{{ editandoId ? 'Editar publicación' : 'Nueva publicación' }}</h3>

      <label class="field">
        <span>Nombre o negocio</span>
        <input v-model="form.nombre" placeholder="Ej. Carlos Ramírez" required />
      </label>

      <label class="field">
        <span>Oficio</span>
        <input
          v-model="form.oficio"
          list="oficios-lista"
          placeholder="Ej. Plomería"
          required
        />
        <datalist id="oficios-lista">
          <option v-for="o in oficios" :key="o.id" :value="o.nombre" />
        </datalist>
      </label>

      <label class="field">
        <span>Zona de atención</span>
        <input v-model="form.zona" placeholder="Ej. Centro, Reforma" required />
      </label>

      <label class="field">
        <span>Teléfono (opcional)</span>
        <input v-model="form.telefono" placeholder="Ej. 951 000 0000" />
      </label>

      <label class="field">
        <span>Descripción (opcional)</span>
        <textarea
          v-model="form.descripcion"
          rows="3"
          placeholder="Describe qué trabajos realizas, horarios o experiencia"
        ></textarea>
      </label>

      <div class="acciones">
        <button type="submit">{{ editandoId ? 'Guardar cambios' : 'Publicar servicio' }}</button>
        <button v-if="editandoId" type="button" class="btn-secondary" @click="limpiarForm">
          Cancelar
        </button>
      </div>
    </form>

    <div class="lista-panel">
      <div v-if="!publicaciones.length && !error" class="empty-state">
        Aún no tienes publicaciones. Crea tu primer servicio con el formulario.
      </div>

      <div class="grid">
        <article v-for="p in publicaciones" :key="p.id" class="card item">
          <div class="item-head">
            <h4>{{ p.nombre }}</h4>
            <span class="pill">{{ p.oficio }}</span>
          </div>
          <p class="zona">📍 {{ p.zona }}</p>
          <p v-if="p.descripcion" class="desc">{{ p.descripcion }}</p>
          <p v-if="p.telefono" class="tel">📞 {{ p.telefono }}</p>
          <div class="acciones item-actions">
            <button type="button" class="btn-secondary" @click="editar(p)">Editar</button>
            <button type="button" class="btn-danger" @click="eliminar(p.id)">Eliminar</button>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pub-layout {
  display: grid;
  grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}

.formulario {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.formulario h3 {
  font-size: 1.08rem;
  margin-bottom: 0.2rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field span {
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--text-muted);
}

.lista-panel {
  min-width: 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
}

.item {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.item-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
}

.item-head h4 {
  font-size: 1rem;
}

.pill {
  background: #fef3c7;
  color: #b45309;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  white-space: nowrap;
}

.zona {
  margin: 0;
  font-size: 0.88rem;
  color: var(--text-muted);
}

.desc {
  margin: 0;
  font-size: 0.9rem;
  color: var(--text-muted);
  line-height: 1.45;
}

.tel {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 500;
}

.acciones {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.item-actions {
  margin-top: auto;
  padding-top: 0.4rem;
}

.item-actions button {
  flex: 1;
}

@media (max-width: 960px) {
  .pub-layout {
    grid-template-columns: 1fr;
  }
}
</style>
