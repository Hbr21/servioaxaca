<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { apiProfesionales, apiSolicitudes } from '../api'
import { useAuthStore } from '../stores/auth'
import InicioCliente from '../components/InicioCliente.vue'
import MisSolicitudes from '../components/MisSolicitudes.vue'
import ResumenProfesional from '../components/ResumenProfesional.vue'
import PublicacionesProfesional from '../components/PublicacionesProfesional.vue'
import SolicitudesProfesional from '../components/SolicitudesProfesional.vue'
import ClientesProfesional from '../components/ClientesProfesional.vue'

const auth = useAuthStore()
const router = useRouter()
const esProfesional = computed(() => auth.usuario?.rol === 'profesional')

const pendientes = ref(0)
const oficios = ref([])

const menu = computed(() =>
  esProfesional.value
    ? [
        { id: 'resumen', texto: 'Resumen', icono: '📊' },
        { id: 'publicaciones', texto: 'Mis publicaciones', icono: '🛠️' },
        {
          id: 'recibidas',
          texto: 'Solicitudes',
          icono: '📩',
          badge: pendientes.value > 0 ? pendientes.value : 0,
        },
        { id: 'clientes', texto: 'Mis clientes', icono: '👥' },
        { id: 'perfil', texto: 'Mi perfil', icono: '👤' },
      ]
    : [
        { id: 'inicio', texto: 'Explorar servicios', icono: '🔍' },
        { id: 'enviadas', texto: 'Mis solicitudes', icono: '📋' },
        { id: 'perfil', texto: 'Mi perfil', icono: '👤' },
      ]
)

const seccion = ref(esProfesional.value ? 'resumen' : 'inicio')

watch(esProfesional, (nuevo) => {
  const idsValidos = menu.value.map((m) => m.id)
  if (!idsValidos.includes(seccion.value)) {
    seccion.value = nuevo ? 'resumen' : 'inicio'
  }
})

const perfilForm = ref({
  nombre: auth.usuario?.nombre || '',
  email: auth.usuario?.email || '',
  telefono: auth.usuario?.telefono || '',
  oficio: auth.usuario?.oficio || '',
  zona: auth.usuario?.zona || '',
  descripcion: auth.usuario?.descripcion || '',
  fotos: Array.isArray(auth.usuario?.fotos) ? [...auth.usuario.fotos] : [],
  password: '',
})
const guardandoPerfil = ref(false)
const procesandoFotos = ref(false)
const perfilError = ref('')
const perfilOk = ref('')

function sincronizarFormulario() {
  perfilForm.value = {
    nombre: auth.usuario?.nombre || '',
    email: auth.usuario?.email || '',
    telefono: auth.usuario?.telefono || '',
    oficio: auth.usuario?.oficio || '',
    zona: auth.usuario?.zona || '',
    descripcion: auth.usuario?.descripcion || '',
    fotos: Array.isArray(auth.usuario?.fotos) ? [...auth.usuario.fotos] : [],
    password: '',
  }
}

watch(
  () => auth.usuario,
  () => {
    sincronizarFormulario()
  }
)

async function cargarPendientes() {
  if (!esProfesional.value) return
  try {
    const { data } = await apiSolicitudes.get('/solicitudes/recibidas')
    pendientes.value = data.filter((s) => s.estado === 'pendiente').length
  } catch {
    // ignore
  }
}

onMounted(async () => {
  const [perfilRes, oficiosRes] = await Promise.allSettled([
    auth.cargarPerfil(),
    apiProfesionales.get('/oficios'),
  ])

  if (perfilRes.status === 'rejected' && perfilRes.reason?.response?.status === 401) {
    auth.logout()
    router.push('/login')
    return
  }

  if (oficiosRes.status === 'fulfilled') {
    oficios.value = oficiosRes.value.data
  }

  sincronizarFormulario()
  await cargarPendientes()
})

function comprimirImagen(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Formato de imagen inválido'))
      img.onload = () => {
        const maxDim = 900
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const escala = maxDim / Math.max(width, height)
          width = Math.round(width * escala)
          height = Math.round(height * escala)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

async function seleccionarFotos(event) {
  const files = Array.from(event.target.files || [])
  if (!files.length) return
  perfilError.value = ''
  procesandoFotos.value = true
  try {
    const restantes = Math.max(0, 6 - perfilForm.value.fotos.length)
    for (const file of files.slice(0, restantes)) {
      const dataUrl = await comprimirImagen(file)
      perfilForm.value.fotos.push(dataUrl)
    }
    if (files.length > restantes) {
      perfilError.value = 'Puedes subir hasta 6 fotos de tus trabajos.'
    }
  } catch {
    perfilError.value = 'Una de las imágenes no se pudo procesar.'
  } finally {
    procesandoFotos.value = false
    event.target.value = ''
  }
}

function quitarFoto(idx) {
  perfilForm.value.fotos.splice(idx, 1)
}

async function guardarPerfil() {
  perfilError.value = ''
  perfilOk.value = ''
  guardandoPerfil.value = true
  try {
    const payload = {
      nombre: perfilForm.value.nombre.trim(),
      email: perfilForm.value.email.trim(),
      telefono: perfilForm.value.telefono.trim() || null,
    }
    if (esProfesional.value) {
      payload.oficio = perfilForm.value.oficio.trim() || null
      payload.zona = perfilForm.value.zona.trim() || null
      payload.descripcion = perfilForm.value.descripcion.trim() || null
      payload.fotos = perfilForm.value.fotos
    }
    if (perfilForm.value.password) {
      payload.password = perfilForm.value.password
    }

    await auth.actualizarPerfil(payload)

    // Si es profesional y agregó un oficio en su perfil, asegura que aparezca en el directorio
    if (esProfesional.value && payload.oficio) {
      try {
        const { data: mias } = await apiProfesionales.get('/profesionales/mios')
        if (!mias.length) {
          await apiProfesionales.post('/profesionales', {
            nombre: payload.nombre,
            oficio: payload.oficio,
            zona: payload.zona || 'Oaxaca',
            telefono: payload.telefono,
            descripcion: payload.descripcion,
          })
        }
      } catch {
        // El perfil se guardó correctamente aunque la publicación automática falle
      }
    }

    perfilForm.value.password = ''
    perfilOk.value = 'Perfil actualizado correctamente.'
  } catch (e) {
    perfilError.value = e.response?.data?.error || 'No se pudo actualizar el perfil'
  } finally {
    guardandoPerfil.value = false
  }
}

const iniciales = computed(() => {
  const nombre = auth.usuario?.nombre || 'U'
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
})

function salir() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <div class="dashboard-layout">
    <aside class="sidebar">
      <div class="user-card">
        <div class="avatar">{{ iniciales }}</div>
        <div class="user-meta">
          <h3>{{ auth.usuario?.nombre }}</h3>
          <span class="role-pill" :class="esProfesional ? 'pro' : 'client'">
            {{ esProfesional ? 'Profesional' : 'Cliente' }}
          </span>
        </div>
      </div>

      <nav class="side-nav" aria-label="Menú del panel">
        <button
          v-for="m in menu"
          :key="m.id"
          type="button"
          class="side-btn"
          :class="{ activo: seccion === m.id }"
          @click="seccion = m.id"
        >
          <span class="side-ico" aria-hidden="true">{{ m.icono }}</span>
          <span class="side-text">{{ m.texto }}</span>
          <span v-if="m.badge" class="side-badge">{{ m.badge }}</span>
        </button>
      </nav>
    </aside>

    <section class="contenido">
      <ResumenProfesional
        v-if="seccion === 'resumen'"
        @ir="seccion = $event"
        @actualizado="cargarPendientes"
      />
      <PublicacionesProfesional v-else-if="seccion === 'publicaciones'" />
      <SolicitudesProfesional
        v-else-if="seccion === 'recibidas'"
        @actualizado="cargarPendientes"
      />
      <ClientesProfesional v-else-if="seccion === 'clientes'" />
      <InicioCliente v-else-if="seccion === 'inicio'" />
      <MisSolicitudes v-else-if="seccion === 'enviadas'" />

      <div v-else-if="seccion === 'perfil'" class="panel-simple">
        <div class="section-head">
          <div>
            <h2>Mi perfil</h2>
            <p>Actualiza tus datos de contacto, oficio y presentación</p>
          </div>
          <router-link
            v-if="esProfesional && auth.usuario?.id"
            :to="`/profesional/${auth.usuario.id}`"
            class="btn-ver-publico"
          >
            Ver mi perfil público →
          </router-link>
        </div>

        <div class="card profile-card">
          <div class="profile-hero">
            <div class="avatar lg">{{ iniciales }}</div>
            <div>
              <h3>{{ auth.usuario?.nombre }}</h3>
              <span class="role-pill" :class="esProfesional ? 'pro' : 'client'">
                {{ esProfesional ? 'Cuenta Profesional' : 'Cuenta Cliente' }}
              </span>
            </div>
          </div>

          <form class="perfil-form" @submit.prevent="guardarPerfil">
            <div class="form-grid">
              <label class="field">
                <span>Nombre completo</span>
                <input v-model="perfilForm.nombre" required placeholder="Tu nombre completo" />
              </label>

              <label class="field">
                <span>Correo electrónico</span>
                <input
                  v-model="perfilForm.email"
                  type="email"
                  required
                  placeholder="tu@correo.com"
                />
              </label>

              <label class="field">
                <span>Número de contacto</span>
                <input
                  v-model="perfilForm.telefono"
                  type="tel"
                  placeholder="Ej. 951 000 0000"
                />
              </label>

              <label v-if="esProfesional" class="field">
                <span>Tu oficio principal</span>
                <input
                  v-model="perfilForm.oficio"
                  list="perfil-oficios"
                  placeholder="Ej. Plomería, Electricidad..."
                />
                <datalist id="perfil-oficios">
                  <option v-for="o in oficios" :key="o.id" :value="o.nombre" />
                </datalist>
              </label>

              <label v-if="esProfesional" class="field">
                <span>Zona de atención</span>
                <input v-model="perfilForm.zona" placeholder="Ej. Centro, Reforma" />
              </label>

              <label class="field">
                <span>Nueva contraseña (opcional)</span>
                <input
                  v-model="perfilForm.password"
                  type="password"
                  minlength="6"
                  placeholder="Déjalo vacío para no cambiarla"
                />
              </label>
            </div>

            <label v-if="esProfesional" class="field">
              <span>Sobre tu trabajo (opcional)</span>
              <textarea
                v-model="perfilForm.descripcion"
                rows="3"
                placeholder="Describe tu experiencia, servicios que realizas o horarios..."
              ></textarea>
            </label>

            <div v-if="esProfesional" class="fotos-box">
              <div class="fotos-head">
                <div>
                  <strong>Fotos de tus trabajos ({{ perfilForm.fotos.length }}/6)</strong>
                  <p>Los clientes las verán al entrar a tu perfil.</p>
                </div>
                <label class="upload-btn" :class="{ disabled: perfilForm.fotos.length >= 6 }">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    :disabled="perfilForm.fotos.length >= 6 || procesandoFotos"
                    @change="seleccionarFotos"
                  />
                  {{ procesandoFotos ? 'Procesando...' : '+ Subir fotos' }}
                </label>
              </div>

              <div v-if="perfilForm.fotos.length" class="fotos-grid">
                <div v-for="(foto, idx) in perfilForm.fotos" :key="idx" class="foto-thumb">
                  <img :src="foto" :alt="`Trabajo ${idx + 1}`" />
                  <button
                    type="button"
                    class="foto-del"
                    title="Quitar foto"
                    @click="quitarFoto(idx)"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>

            <p v-if="perfilError" class="alert alert-error">{{ perfilError }}</p>
            <p v-if="perfilOk" class="alert alert-success">{{ perfilOk }}</p>

            <div class="perfil-actions">
              <button type="submit" :disabled="guardandoPerfil || procesandoFotos">
                {{ guardandoPerfil ? 'Guardando...' : 'Guardar cambios' }}
              </button>
              <button
                type="button"
                class="btn-secondary"
                :disabled="guardandoPerfil"
                @click="sincronizarFormulario"
              >
                Restablecer
              </button>
            </div>
          </form>

          <div class="logout-zone">
            <div>
              <strong>Sesión</strong>
              <p>Cierra tu sesión actual en este dispositivo.</p>
            </div>
            <button type="button" class="btn-danger" @click="salir">Cerrar sesión</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dashboard-layout {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 1.5rem;
  align-items: start;
  min-height: calc(100vh - 150px);
}

.sidebar {
  position: sticky;
  top: 78px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.user-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-bottom: 0.9rem;
  border-bottom: 1px solid var(--border);
}

.avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary), #14b8a6);
  color: #fff;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.avatar.lg {
  width: 58px;
  height: 58px;
  font-size: 1.2rem;
}

.user-meta {
  min-width: 0;
}

.user-meta h3 {
  font-size: 0.98rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.role-pill {
  display: inline-block;
  margin-top: 0.2rem;
  font-size: 0.74rem;
  font-weight: 600;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
}

.role-pill.pro {
  background: #fef3c7;
  color: #b45309;
}

.role-pill.client {
  background: var(--primary-soft);
  color: var(--primary);
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.side-btn {
  width: 100%;
  justify-content: flex-start;
  background: transparent;
  color: var(--text-muted);
  border: 1px solid transparent;
  padding: 0.6rem 0.8rem;
  border-radius: var(--radius-sm);
  font-size: 0.94rem;
}

.side-btn:hover {
  background: var(--surface-alt);
  color: var(--text);
}

.side-btn.activo {
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 600;
}

.side-ico {
  font-size: 1rem;
  line-height: 1;
}

.side-text {
  flex: 1;
  text-align: left;
}

.side-badge {
  background: #d97706;
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
}

.contenido {
  min-width: 0;
  width: 100%;
}

.panel-simple {
  max-width: 760px;
}

.btn-ver-publico {
  font-size: 0.9rem;
  font-weight: 600;
  padding: 0.48rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--primary-soft);
  color: var(--primary);
}

.btn-ver-publico:hover {
  text-decoration: none;
  background: #99f6e4;
}

.profile-card {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.profile-hero {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border);
}

.perfil-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 0.9rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field span {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-muted);
}

.fotos-box {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.fotos-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.fotos-head p {
  margin: 0.2rem 0 0;
  font-size: 0.84rem;
  color: var(--text-muted);
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--surface);
  color: var(--primary);
  border: 1px solid var(--primary);
  border-radius: var(--radius-sm);
  padding: 0.48rem 0.9rem;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
}

.upload-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.upload-btn input {
  display: none;
}

.fotos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 0.65rem;
}

.foto-thumb {
  position: relative;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border);
  aspect-ratio: 4 / 3;
  background: #e2e8f0;
}

.foto-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.foto-del {
  position: absolute;
  top: 0.3rem;
  right: 0.3rem;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.75);
  color: #fff;
  font-size: 0.75rem;
}

.perfil-actions {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.logout-zone {
  margin-top: 0.5rem;
  padding-top: 1.15rem;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.logout-zone p {
  margin: 0.2rem 0 0;
  font-size: 0.86rem;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .dashboard-layout {
    grid-template-columns: 1fr;
    gap: 1rem;
    min-height: auto;
  }

  .sidebar {
    position: static;
    padding: 0.85rem;
    gap: 0.75rem;
  }

  .side-nav {
    flex-direction: row;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0.2rem;
    -webkit-overflow-scrolling: touch;
  }

  .side-btn {
    width: auto;
    flex: 0 0 auto;
    white-space: nowrap;
    padding: 0.5rem 0.8rem;
  }
}
</style>
