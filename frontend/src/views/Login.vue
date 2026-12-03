<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const email = ref('')
const password = ref('')
const cargando = ref(false)
const error = ref('')

async function enviar() {
  error.value = ''
  cargando.value = true
  try {
    await auth.login(email.value, password.value)
    router.push('/dashboard')
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo iniciar sesión'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card auth-card">
      <div class="auth-head">
        <h2>Iniciar sesión</h2>
        <p>Accede a tu panel de ServiOaxaca</p>
      </div>

      <form class="auth-form" @submit.prevent="enviar">
        <label class="field">
          <span>Correo electrónico</span>
          <input v-model="email" type="email" placeholder="tu@correo.com" required />
        </label>

        <label class="field">
          <span>Contraseña</span>
          <input v-model="password" type="password" placeholder="••••••••" required />
        </label>

        <div class="forgot-row">
          <router-link to="/recuperar" class="forgot-link">
            ¿Se te olvidó tu contraseña?
          </router-link>
        </div>

        <p v-if="error" class="alert alert-error">{{ error }}</p>

        <button type="submit" class="submit-btn" :disabled="cargando">
          {{ cargando ? 'Entrando...' : 'Entrar' }}
        </button>
      </form>

      <p class="auth-foot">
        ¿Aún no tienes cuenta? <router-link to="/registro">Registrarme</router-link>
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
  max-width: 420px;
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

.forgot-row {
  display: flex;
  justify-content: flex-end;
  margin-top: -0.35rem;
}

.forgot-link {
  font-size: 0.86rem;
  font-weight: 500;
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
