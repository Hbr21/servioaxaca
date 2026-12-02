<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const nombre = ref('')
const email = ref('')
const password = ref('')
const rol = ref('cliente')
const cargando = ref(false)
const error = ref('')

async function enviar() {
  error.value = ''
  cargando.value = true
  try {
    await auth.registrar({
      nombre: nombre.value.trim(),
      email: email.value.trim(),
      password: password.value,
      rol: rol.value,
    })
    router.push('/login')
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo registrar'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card auth-card">
      <div class="auth-head">
        <h2>Crear cuenta</h2>
        <p>Únete como cliente o profesional de oficios</p>
      </div>

      <form class="auth-form" @submit.prevent="enviar">
        <label class="field">
          <span>Nombre completo</span>
          <input v-model="nombre" placeholder="Ej. Pedro Cruz" required />
        </label>

        <label class="field">
          <span>Correo electrónico</span>
          <input v-model="email" type="email" placeholder="tu@correo.com" required />
        </label>

        <label class="field">
          <span>Contraseña</span>
          <input
            v-model="password"
            type="password"
            placeholder="Mínimo 6 caracteres"
            minlength="6"
            required
          />
        </label>

        <label class="field">
          <span>¿Cómo usarás ServiOaxaca?</span>
          <select v-model="rol">
            <option value="cliente">Busco profesionales (Cliente)</option>
            <option value="profesional">Ofrezco mis servicios (Profesional)</option>
          </select>
        </label>

        <p v-if="error" class="alert alert-error">{{ error }}</p>

        <button type="submit" class="submit-btn" :disabled="cargando">
          {{ cargando ? 'Creando cuenta...' : 'Registrarme' }}
        </button>
      </form>

      <p class="auth-foot">
        ¿Ya tienes cuenta? <router-link to="/login">Iniciar sesión</router-link>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-wrap {
  min-height: calc(100vh - 180px);
  display: grid;
  place-items: center;
  padding: 1rem 0;
}

.auth-card {
  width: 100%;
  max-width: 440px;
  padding: 1.75rem;
}

.auth-head {
  margin-bottom: 1.25rem;
}

.auth-head p {
  margin: 0.25rem 0 0;
  color: var(--text-muted);
  font-size: 0.92rem;
}

.auth-form {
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

.submit-btn {
  width: 100%;
  margin-top: 0.25rem;
}

.auth-foot {
  margin: 1.15rem 0 0;
  text-align: center;
  font-size: 0.9rem;
  color: var(--text-muted);
}
</style>
