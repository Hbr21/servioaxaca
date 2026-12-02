<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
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

const menu = computed(() =>
  esProfesional.value
    ? [
        { id: 'resumen', texto: 'Resumen', icono: '📊' },
        { id: 'publicaciones', texto: 'Mis publicaciones', icono: '🛠️' },
        { id: 'recibidas', texto: 'Solicitudes', icono: '📩' },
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

const perfilForm = ref({
  nombre: auth.usuario?.nombre || '',
  email: auth.usuario?.email || '',
  password: '',
})
const guardandoPerfil = ref(false)
const perfilError = ref('')
const perfilOk = ref('')

function sincronizarFormulario() {
  perfilForm.value.nombre = auth.usuario?.nombre || ''
  perfilForm.value.email = auth.usuario?.email || ''
  perfilForm.value.password = ''
}

watch(
  () => auth.usuario,
  () => {
    sincronizarFormulario()
  }
)

onMounted(async () => {
  try {
    await auth.cargarPerfil()
    sincronizarFormulario()
  } catch (e) {
    if (e.response?.status === 401) {
      auth.logout()
      router.push('/login')
    }
  }
})

async function guardarPerfil() {
  perfilError.value = ''
  perfilOk.value = ''
  guardandoPerfil.value = true
  try {
    const payload = {
      nombre: perfilForm.value.nombre.trim(),
      email: perfilForm.value.email.trim(),
    }
    if (perfilForm.value.password) {
      payload.password = perfilForm.value.password
    }
    await auth.actualizarPerfil(payload)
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
          <span>{{ m.texto }}</span>
        </button>
      </nav>

      <button type="button" class="btn-secondary side-logout" @click="salir">
        Cerrar sesión
      </button>
    </aside>

    <section class="contenido">
      <ResumenProfesional v-if="seccion === 'resumen'" @ir="seccion = $event" />
      <PublicacionesProfesional v-else-if="seccion === 'publicaciones'" />
      <SolicitudesProfesional v-else-if="seccion === 'recibidas'" />
      <ClientesProfesional v-else-if="seccion === 'clientes'" />
      <InicioCliente v-else-if="seccion === 'inicio'" />
      <MisSolicitudes v-else-if="seccion === 'enviadas'" />

      <div v-else-if="seccion === 'perfil'" class="panel-simple">
        <div class="section-head">
          <div>
            <h2>Mi perfil</h2>
            <p>Actualiza tus datos de acceso y nombre visible en ServiOaxaca</p>
          </div>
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
            <label class="field">
              <span>Nombre completo</span>
              <input v-model="perfilForm.nombre" required placeholder="Tu nombre completo" />
            </label>

            <label class="field">
              <span>Correo electrónico</span>
              <input v-model="perfilForm.email" type="email" required placeholder="tu@correo.com" />
            </label>

            <label class="field">
              <span>Nueva contraseña (opcional)</span>
              <input
                v-model="perfilForm.password"
                type="password"
                minlength="6"
                placeholder="Déjalo vacío para mantener la actual"
              />
            </label>

            <p v-if="perfilError" class="alert alert-error">{{ perfilError }}</p>
            <p v-if="perfilOk" class="alert alert-success">{{ perfilOk }}</p>

            <div class="perfil-actions">
              <button type="submit" :disabled="guardandoPerfil">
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

.side-logout {
  width: 100%;
  margin-top: 0.25rem;
}

.contenido {
  min-width: 0;
  width: 100%;
}

.panel-simple {
  max-width: 640px;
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

.perfil-actions {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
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

  .side-logout {
    display: none;
  }
}
</style>
