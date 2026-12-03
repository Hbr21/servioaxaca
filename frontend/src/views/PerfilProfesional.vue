<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiAuth, apiProfesionales, apiSolicitudes } from '../api'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const cargando = ref(true)
const error = ref('')
const perfil = ref(null)
const publicaciones = ref([])
const resenas = ref([])
const promedio = ref(0)
const totalResenas = ref(0)

const fotoZoom = ref('')

// Solicitud
const modalSolicitud = ref(false)
const pubSeleccionada = ref(null)
const mensajeSolicitud = ref('')
const enviandoSolicitud = ref(false)
const solicitudOk = ref('')
const solicitudError = ref('')

// Reseña
const calificacion = ref(5)
const comentario = ref('')
const enviandoResena = ref(false)
const resenaOk = ref('')
const resenaError = ref('')

const esPubEjemplo = computed(() => String(route.params.id).startsWith('pub-'))
const usuarioId = computed(() => {
  if (esPubEjemplo.value) return perfil.value?.usuario_id || null
  const n = Number(route.params.id)
  return Number.isInteger(n) && n > 0 ? n : null
})

const iniciales = computed(() =>
  (perfil.value?.nombre || 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
)

const telefonoLimpio = computed(() => (perfil.value?.telefono || '').replace(/\D/g, ''))

const puedeDejarResena = computed(
  () =>
    auth.logueado &&
    auth.usuario?.rol === 'cliente' &&
    usuarioId.value &&
    Number(auth.usuario?.id) !== Number(usuarioId.value)
)

const puedeSolicitar = computed(
  () =>
    usuarioId.value &&
    (!auth.logueado || Number(auth.usuario?.id) !== Number(usuarioId.value))
)

async function cargarTodo() {
  cargando.value = true
  error.value = ''
  perfil.value = null
  publicaciones.value = []
  resenas.value = []
  promedio.value = 0
  totalResenas.value = 0

  try {
    if (esPubEjemplo.value) {
      const pubId = String(route.params.id).replace('pub-', '')
      const { data } = await apiProfesionales.get(`/profesionales/${pubId}`)
      perfil.value = {
        nombre: data.nombre,
        oficio: data.oficio,
        zona: data.zona,
        telefono: data.telefono,
        descripcion: data.descripcion,
        usuario_id: data.usuario_id,
        fotos: [],
      }
      publicaciones.value = [data]
      if (data.usuario_id) {
        await cargarResenas(data.usuario_id)
      }
    } else {
      const id = Number(route.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        error.value = 'Perfil no encontrado'
        cargando.value = false
        return
      }

      const [userRes, pubsRes, resenasRes] = await Promise.allSettled([
        apiAuth.get(`/usuarios/${id}`),
        apiProfesionales.get('/profesionales'),
        apiProfesionales.get(`/resenas/${id}`),
      ])

      if (pubsRes.status === 'fulfilled') {
        publicaciones.value = pubsRes.value.data.filter(
          (p) => Number(p.usuario_id) === id
        )
      }

      if (userRes.status === 'fulfilled') {
        const u = userRes.value.data
        const primeraPub = publicaciones.value[0]
        perfil.value = {
          ...u,
          oficio: u.oficio || primeraPub?.oficio || '',
          zona: u.zona || primeraPub?.zona || '',
          telefono: u.telefono || primeraPub?.telefono || '',
          descripcion: u.descripcion || primeraPub?.descripcion || '',
          fotos: Array.isArray(u.fotos) ? u.fotos : [],
        }
      } else if (publicaciones.value.length) {
        const primeraPub = publicaciones.value[0]
        perfil.value = {
          id,
          nombre: primeraPub.nombre,
          oficio: primeraPub.oficio,
          zona: primeraPub.zona,
          telefono: primeraPub.telefono,
          descripcion: primeraPub.descripcion,
          fotos: [],
        }
      } else {
        error.value = 'No se encontró el perfil de este profesional'
      }

      if (resenasRes.status === 'fulfilled') {
        promedio.value = resenasRes.value.data.promedio || 0
        totalResenas.value = resenasRes.value.data.total || 0
        resenas.value = resenasRes.value.data.resenas || []
      }
    }
  } catch {
    error.value = 'No se pudo cargar el perfil del profesional'
  } finally {
    cargando.value = false
  }
}

async function cargarResenas(id) {
  try {
    const { data } = await apiProfesionales.get(`/resenas/${id}`)
    promedio.value = data.promedio || 0
    totalResenas.value = data.total || 0
    resenas.value = data.resenas || []
  } catch {
    // ignore
  }
}

onMounted(cargarTodo)
watch(() => route.params.id, cargarTodo)

function abrirSolicitud(pub = null) {
  if (!auth.logueado) {
    router.push('/login')
    return
  }
  pubSeleccionada.value = pub || publicaciones.value[0] || null
  mensajeSolicitud.value = ''
  solicitudError.value = ''
  solicitudOk.value = ''
  modalSolicitud.value = true
}

async function enviarSolicitud() {
  enviandoSolicitud.value = true
  solicitudError.value = ''
  try {
    const payload = pubSeleccionada.value
      ? {
          publicacion_id: pubSeleccionada.value.id,
          mensaje: mensajeSolicitud.value,
        }
      : {
          profesional_usuario_id: usuarioId.value,
          profesional_nombre: perfil.value.nombre,
          oficio: perfil.value.oficio || 'Servicio profesional',
          mensaje: mensajeSolicitud.value,
        }

    await apiSolicitudes.post('/solicitudes', payload)
    modalSolicitud.value = false
    solicitudOk.value = `Solicitud enviada a ${perfil.value.nombre}.`
  } catch (e) {
    solicitudError.value = e.response?.data?.error || 'No se pudo enviar la solicitud'
  } finally {
    enviandoSolicitud.value = false
  }
}

async function enviarResena() {
  if (!usuarioId.value) return
  resenaError.value = ''
  resenaOk.value = ''
  enviandoResena.value = true
  try {
    await apiProfesionales.post(`/resenas/${usuarioId.value}`, {
      calificacion: calificacion.value,
      comentario: comentario.value,
    })
    comentario.value = ''
    calificacion.value = 5
    resenaOk.value = '¡Gracias por compartir tu reseña!'
    await cargarResenas(usuarioId.value)
  } catch (e) {
    resenaError.value = e.response?.data?.error || 'No se pudo publicar la reseña'
  } finally {
    enviandoResena.value = false
  }
}

const fecha = (f) => new Date(f).toLocaleDateString('es-MX')
</script>

<template>
  <div class="perfil-page">
    <div class="back-row">
      <button type="button" class="btn-secondary" @click="router.back()">← Volver</button>
    </div>

    <div v-if="cargando" class="skeleton-grid">
      <div class="skeleton-card" style="height: 220px"></div>
      <div class="skeleton-card" style="height: 220px"></div>
    </div>

    <p v-else-if="error" class="alert alert-error">{{ error }}</p>

    <template v-else-if="perfil">
      <section class="card hero-perfil">
        <div class="hero-left">
          <div class="avatar-xl">{{ iniciales }}</div>
          <div>
            <div class="title-row">
              <h1>{{ perfil.nombre }}</h1>
              <span v-if="totalResenas > 0" class="rating-badge">
                ★ {{ promedio }} ({{ totalResenas }} {{ totalResenas === 1 ? 'reseña' : 'reseñas' }})
              </span>
              <span v-else class="rating-badge muted">Sin reseñas aún</span>
            </div>

            <div class="pills">
              <span v-if="perfil.oficio" class="pill-oficio">{{ perfil.oficio }}</span>
              <span v-if="perfil.zona" class="pill-zona">📍 {{ perfil.zona }}</span>
            </div>

            <p v-if="perfil.descripcion" class="bio">{{ perfil.descripcion }}</p>
          </div>
        </div>

        <div class="hero-actions">
          <a v-if="telefonoLimpio" :href="`tel:${telefonoLimpio}`" class="btn-outline">
            📞 {{ perfil.telefono }}
          </a>
          <a
            v-if="telefonoLimpio.length >= 10"
            :href="`https://wa.me/${telefonoLimpio.length === 10 ? '52' + telefonoLimpio : telefonoLimpio}`"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-wa"
          >
            WhatsApp
          </a>
          <button v-if="puedeSolicitar" type="button" @click="abrirSolicitud()">
            {{ auth.logueado ? 'Solicitar servicio' : 'Inicia sesión para solicitar' }}
          </button>
        </div>
      </section>

      <p v-if="solicitudOk" class="alert alert-success">{{ solicitudOk }}</p>

      <!-- Fotos de trabajos -->
      <section v-if="perfil.fotos?.length" class="card section-box">
        <h3>Fotos de trabajos realizados ({{ perfil.fotos.length }})</h3>
        <div class="galeria">
          <button
            v-for="(foto, idx) in perfil.fotos"
            :key="idx"
            type="button"
            class="foto-btn"
            @click="fotoZoom = foto"
          >
            <img :src="foto" :alt="`Trabajo ${idx + 1} de ${perfil.nombre}`" />
          </button>
        </div>
      </section>

      <!-- Publicaciones -->
      <section v-if="publicaciones.length" class="card section-box">
        <h3>Servicios publicados</h3>
        <div class="pubs-grid">
          <article v-for="p in publicaciones" :key="p.id" class="pub-card">
            <div class="pub-top">
              <strong>{{ p.oficio }}</strong>
              <span class="pill-zona">📍 {{ p.zona }}</span>
            </div>
            <p v-if="p.descripcion" class="pub-desc">{{ p.descripcion }}</p>
            <button
              v-if="puedeSolicitar && p.usuario_id"
              type="button"
              class="btn-secondary"
              @click="abrirSolicitud(p)"
            >
              Solicitar este servicio
            </button>
          </article>
        </div>
      </section>

      <!-- Reseñas -->
      <section class="card section-box">
        <div class="resenas-head">
          <div>
            <h3>Reseñas de clientes</h3>
            <p class="sub">
              {{
                totalResenas
                  ? `Calificación promedio: ★ ${promedio} de 5 (${totalResenas})`
                  : 'Sé el primero en dejar una reseña sobre su trabajo'
              }}
            </p>
          </div>
        </div>

        <form v-if="puedeDejarResena" class="resena-form" @submit.prevent="enviarResena">
          <div class="stars-row">
            <span>Tu calificación:</span>
            <div class="stars">
              <button
                v-for="n in 5"
                :key="n"
                type="button"
                class="star-btn"
                :class="{ active: n <= calificacion }"
                @click="calificacion = n"
              >
                ★
              </button>
            </div>
          </div>

          <textarea
            v-model="comentario"
            rows="3"
            placeholder="Cuéntale a otros clientes cómo fue tu experiencia..."
          ></textarea>

          <p v-if="resenaError" class="alert alert-error">{{ resenaError }}</p>
          <p v-if="resenaOk" class="alert alert-success">{{ resenaOk }}</p>

          <div>
            <button type="submit" :disabled="enviandoResena">
              {{ enviandoResena ? 'Publicando...' : 'Publicar reseña' }}
            </button>
          </div>
        </form>

        <div v-else-if="!auth.logueado && usuarioId" class="login-hint">
          <router-link to="/login">Inicia sesión como cliente</router-link> para dejar una reseña.
        </div>

        <div v-if="resenas.length" class="resenas-lista">
          <article v-for="r in resenas" :key="r.id" class="resena-item">
            <div class="resena-top">
              <strong>{{ r.cliente_nombre }}</strong>
              <span class="resena-stars">{{ '★'.repeat(r.calificacion) }}{{ '☆'.repeat(5 - r.calificacion) }}</span>
            </div>
            <span class="resena-fecha">{{ fecha(r.creado_en) }}</span>
            <p v-if="r.comentario" class="resena-txt">{{ r.comentario }}</p>
          </article>
        </div>
      </section>
    </template>

    <!-- Modal solicitud -->
    <div v-if="modalSolicitud" class="modal-backdrop" @click.self="modalSolicitud = false">
      <form class="modal-card" @submit.prevent="enviarSolicitud">
        <div class="modal-head">
          <div>
            <h3>Solicitar servicio</h3>
            <p class="sub">
              {{ perfil.nombre }} · {{ pubSeleccionada?.oficio || perfil.oficio }}
            </p>
          </div>
          <button type="button" class="modal-close" @click="modalSolicitud = false">✕</button>
        </div>

        <textarea
          v-model="mensajeSolicitud"
          rows="4"
          placeholder="Describe qué necesitas, dirección aproximada o disponibilidad..."
        ></textarea>

        <p v-if="solicitudError" class="alert alert-error">{{ solicitudError }}</p>

        <div class="modal-actions">
          <button type="submit" :disabled="enviandoSolicitud">
            {{ enviandoSolicitud ? 'Enviando...' : 'Enviar solicitud' }}
          </button>
          <button type="button" class="btn-secondary" @click="modalSolicitud = false">
            Cancelar
          </button>
        </div>
      </form>
    </div>

    <!-- Lightbox foto -->
    <div v-if="fotoZoom" class="modal-backdrop" @click="fotoZoom = ''">
      <div class="lightbox" @click.stop>
        <button type="button" class="modal-close lightbox-close" @click="fotoZoom = ''">✕</button>
        <img :src="fotoZoom" alt="Foto de trabajo ampliada" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.perfil-page {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.back-row {
  display: flex;
  align-items: center;
}

.hero-perfil {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1.25rem;
  flex-wrap: wrap;
}

.hero-left {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  flex: 1;
  min-width: 240px;
}

.avatar-xl {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary), #14b8a6);
  color: #fff;
  font-size: 1.45rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.title-row h1 {
  font-size: 1.5rem;
}

.rating-badge {
  background: #fef3c7;
  color: #b45309;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
}

.rating-badge.muted {
  background: var(--surface-alt);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.pills {
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
  margin-top: 0.45rem;
}

.pill-oficio {
  background: #fef3c7;
  color: #b45309;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 0.18rem 0.6rem;
  border-radius: 999px;
}

.pill-zona {
  background: var(--surface-alt);
  color: var(--text-muted);
  border: 1px solid var(--border);
  font-size: 0.82rem;
  padding: 0.18rem 0.6rem;
  border-radius: 999px;
}

.bio {
  margin: 0.7rem 0 0;
  color: var(--text-muted);
  line-height: 1.5;
}

.hero-actions {
  display: flex;
  gap: 0.55rem;
  flex-wrap: wrap;
  align-items: center;
}

.btn-outline {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  padding: 0.55rem 0.9rem;
  border-radius: var(--radius-sm);
  font-weight: 500;
}

.btn-wa {
  background: #dcfce7;
  color: #15803d;
  padding: 0.55rem 0.9rem;
  border-radius: var(--radius-sm);
  font-weight: 600;
}

.btn-wa:hover {
  background: #bbf7d0;
  text-decoration: none;
}

.section-box {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.section-box h3 {
  font-size: 1.15rem;
}

.galeria {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 0.75rem;
}

.foto-btn {
  padding: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--surface-alt);
  aspect-ratio: 4 / 3;
}

.foto-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.pubs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 0.85rem;
}

.pub-card {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.pub-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.pub-desc {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.sub {
  margin: 0.25rem 0 0;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.resena-form {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.stars-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.stars {
  display: flex;
  gap: 0.2rem;
}

.star-btn {
  background: transparent;
  border: none;
  padding: 0.15rem 0.25rem;
  font-size: 1.45rem;
  line-height: 1;
  color: #cbd5e1;
}

.star-btn:hover:not(:disabled) {
  background: transparent;
}

.star-btn.active {
  color: #f59e0b;
}

.login-hint {
  font-size: 0.92rem;
  color: var(--text-muted);
}

.resenas-lista {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.resena-item {
  border-top: 1px solid var(--border);
  padding-top: 0.75rem;
}

.resena-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.resena-stars {
  color: #f59e0b;
  letter-spacing: 0.08em;
}

.resena-fecha {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.resena-txt {
  margin: 0.35rem 0 0;
  color: var(--text);
  font-size: 0.93rem;
  line-height: 1.45;
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.lightbox {
  position: relative;
  max-width: 90vw;
  max-height: 85vh;
}

.lightbox img {
  max-width: 100%;
  max-height: 85vh;
  border-radius: var(--radius);
  display: block;
}

.lightbox-close {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
}
</style>
