<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiProfesionales } from '../api'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()

const publicaciones = ref([])
const oficios = ref([])
const confirmarEliminarId = ref(null)
const cargando = ref(true)
const guardando = ref(false)
const guardandoEdicion = ref(false)
const busqueda = ref('')
const error = ref('')
const mensaje = ref('')

const form = ref({
  nombre: auth.usuario?.nombre || '',
  oficio: auth.usuario?.oficio || '',
  zona: auth.usuario?.zona || '',
  telefono: auth.usuario?.telefono || '',
  descripcion: auth.usuario?.descripcion || '',
})

const editModal = ref(null)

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
  cargando.value = false
}

onMounted(cargar)

const filtradas = computed(() => {
  const txt = busqueda.value.trim().toLowerCase()
  if (!txt) return publicaciones.value
  return publicaciones.value.filter(
    (p) =>
      p.nombre?.toLowerCase().includes(txt) ||
      p.oficio?.toLowerCase().includes(txt) ||
      p.zona?.toLowerCase().includes(txt) ||
      p.descripcion?.toLowerCase().includes(txt)
  )
})

function limpiarForm() {
  form.value = {
    nombre: auth.usuario?.nombre || '',
    oficio: auth.usuario?.oficio || '',
    zona: auth.usuario?.zona || '',
    telefono: auth.usuario?.telefono || '',
    descripcion: auth.usuario?.descripcion || '',
  }
}

async function crear() {
  error.value = ''
  mensaje.value = ''
  guardando.value = true
  const payload = {
    nombre: form.value.nombre.trim(),
    oficio: form.value.oficio.trim(),
    zona: form.value.zona.trim(),
    telefono: form.value.telefono.trim() || null,
    descripcion: form.value.descripcion.trim() || null,
  }
  try {
    await apiProfesionales.post('/profesionales', payload)
    mensaje.value = 'Publicación creada.'
    limpiarForm()
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo guardar la publicación'
  } finally {
    guardando.value = false
  }
}

function abrirEdicion(p) {
  error.value = ''
  mensaje.value = ''
  confirmarEliminarId.value = null
  editModal.value = {
    id: p.id,
    nombre: p.nombre || '',
    oficio: p.oficio || '',
    zona: p.zona || '',
    telefono: p.telefono || '',
    descripcion: p.descripcion || '',
  }
}

async function guardarEdicion() {
  if (!editModal.value) return
  error.value = ''
  mensaje.value = ''
  guardandoEdicion.value = true
  try {
    await apiProfesionales.put(`/profesionales/${editModal.value.id}`, {
      nombre: editModal.value.nombre.trim(),
      oficio: editModal.value.oficio.trim(),
      zona: editModal.value.zona.trim(),
      telefono: editModal.value.telefono.trim() || null,
      descripcion: editModal.value.descripcion.trim() || null,
    })
    editModal.value = null
    mensaje.value = 'Publicación actualizada correctamente.'
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo actualizar la publicación'
  } finally {
    guardandoEdicion.value = false
  }
}

async function eliminar(id) {
  error.value = ''
  mensaje.value = ''
  try {
    await apiProfesionales.delete(`/profesionales/${id}`)
    confirmarEliminarId.value = null
    mensaje.value = 'Publicación eliminada.'
    await cargar()
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo eliminar la publicación'
  }
}
</script>

<template>
  <div class="pub-wrap">
    <div class="section-head">
      <div>
        <h2>Mis publicaciones</h2>
        <p>Crea, edita y administra los servicios que ofreces a tus clientes</p>
      </div>
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>
    <p v-if="mensaje" class="alert alert-success">{{ mensaje }}</p>

    <div class="pub-layout">
      <form class="card formulario" @submit.prevent="crear">
        <h3>Nueva publicación</h3>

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
          <button type="submit" :disabled="guardando">
            {{ guardando ? 'Publicando...' : 'Publicar servicio' }}
          </button>
        </div>
      </form>

      <div class="lista-panel">
        <div v-if="publicaciones.length" class="search-bar">
          <input v-model="busqueda" placeholder="Filtrar mis publicaciones..." />
        </div>

        <p v-if="cargando" class="loading-txt">Cargando publicaciones...</p>

        <div v-else-if="!publicaciones.length && !error" class="empty-state">
          Aún no tienes publicaciones. Crea tu primer servicio con el formulario.
        </div>

        <div v-else-if="!filtradas.length" class="empty-state">
          No hay publicaciones que coincidan con "{{ busqueda }}".
        </div>

        <div v-else class="grid">
          <article v-for="p in filtradas" :key="p.id" class="card item">
            <div class="item-head">
              <h4>{{ p.nombre }}</h4>
              <span class="pill">{{ p.oficio }}</span>
            </div>
            <p class="zona">📍 {{ p.zona }}</p>
            <p v-if="p.descripcion" class="desc">{{ p.descripcion }}</p>
            <p v-if="p.telefono" class="tel">📞 {{ p.telefono }}</p>

            <div v-if="confirmarEliminarId === p.id" class="confirm-box">
              <span>¿Eliminar esta publicación?</span>
              <div class="acciones">
                <button type="button" class="btn-danger" @click="eliminar(p.id)">
                  Sí, eliminar
                </button>
                <button
                  type="button"
                  class="btn-secondary"
                  @click="confirmarEliminarId = null"
                >
                  No
                </button>
              </div>
            </div>

            <div v-else class="acciones item-actions">
              <button type="button" class="btn-secondary" @click="abrirEdicion(p)">Editar</button>
              <button
                type="button"
                class="btn-danger"
                @click="confirmarEliminarId = p.id"
              >
                Eliminar
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>

    <!-- Modal editar publicación -->
    <div v-if="editModal" class="modal-backdrop" @click.self="editModal = null">
      <form class="modal-card" @submit.prevent="guardarEdicion">
        <div class="modal-head">
          <h3>Editar publicación</h3>
          <button type="button" class="modal-close" @click="editModal = null">✕</button>
        </div>

        <label class="field">
          <span>Nombre o negocio</span>
          <input v-model="editModal.nombre" required />
        </label>

        <label class="field">
          <span>Oficio</span>
          <input v-model="editModal.oficio" list="oficios-lista" required />
        </label>

        <label class="field">
          <span>Zona de atención</span>
          <input v-model="editModal.zona" required />
        </label>

        <label class="field">
          <span>Teléfono (opcional)</span>
          <input v-model="editModal.telefono" />
        </label>

        <label class="field">
          <span>Descripción (opcional)</span>
          <textarea v-model="editModal.descripcion" rows="3"></textarea>
        </label>

        <div class="acciones">
          <button type="submit" :disabled="guardandoEdicion">
            {{ guardandoEdicion ? 'Guardando...' : 'Guardar cambios' }}
          </button>
          <button
            type="button"
            class="btn-secondary"
            :disabled="guardandoEdicion"
            @click="editModal = null"
          >
            Cancelar
          </button>
        </div>
      </form>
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

.loading-txt {
  color: var(--text-muted);
  margin: 0.5rem 0;
}

.search-bar {
  margin-bottom: 1rem;
  max-width: 360px;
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

.confirm-box {
  margin-top: auto;
  padding-top: 0.5rem;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  font-size: 0.86rem;
  color: var(--danger);
  font-weight: 500;
}

@media (max-width: 960px) {
  .pub-layout {
    grid-template-columns: 1fr;
  }
}
</style>
