<script setup>
import { ref } from 'vue'
import { apiAuth } from '../api'

const paso = ref(1) // 1: correo, 2: código 5 dígitos, 3: nueva contraseña, 4: listo
const email = ref('')
const codigo = ref('')
const password = ref('')
const confirmar = ref('')
const cargando = ref(false)
const error = ref('')
const info = ref('')
const codigoDemo = ref('')

async function enviarCodigo() {
  error.value = ''
  info.value = ''
  codigoDemo.value = ''
  cargando.value = true
  try {
    const { data } = await apiAuth.post('/forgot-password', {
      email: email.value.trim(),
    })
    info.value = data.mensaje || 'Enviamos un código de 5 dígitos a tu correo.'
    if (data.codigoDemo) {
      codigoDemo.value = data.codigoDemo
    }
    paso.value = 2
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo enviar el código'
  } finally {
    cargando.value = false
  }
}

async function verificarCodigo() {
  error.value = ''
  const limpio = codigo.value.replace(/\D/g, '').slice(0, 5)
  codigo.value = limpio
  if (!/^\d{5}$/.test(limpio)) {
    error.value = 'El código debe tener exactamente 5 dígitos.'
    return
  }

  cargando.value = true
  try {
    await apiAuth.post('/verify-reset-code', {
      email: email.value.trim(),
      codigo: limpio,
    })
    paso.value = 3
  } catch (e) {
    error.value = e.response?.data?.error || 'Código incorrecto o expirado'
  } finally {
    cargando.value = false
  }
}

async function guardarPassword() {
  error.value = ''
  if (password.value.length < 6) {
    error.value = 'La contraseña debe tener al menos 6 caracteres.'
    return
  }
  if (password.value !== confirmar.value) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }

  cargando.value = true
  try {
    await apiAuth.post('/reset-password', {
      email: email.value.trim(),
      codigo: codigo.value.trim(),
      password: password.value,
    })
    paso.value = 4
  } catch (e) {
    error.value = e.response?.data?.error || 'No se pudo actualizar la contraseña'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card auth-card">
      <div class="auth-head">
        <h2>Recuperar contraseña</h2>
        <p v-if="paso === 1">Te enviaremos un código de 5 dígitos a tu correo.</p>
        <p v-else-if="paso === 2">Ingresa el código de 5 dígitos enviado a {{ email }}.</p>
        <p v-else-if="paso === 3">Escribe tu nueva contraseña.</p>
        <p v-else>Tu contraseña ha sido restablecida.</p>
      </div>

      <!-- Paso 1: Solicitar correo -->
      <form v-if="paso === 1" class="auth-form" @submit.prevent="enviarCodigo">
        <label class="field">
          <span>Correo electrónico registrado</span>
          <input v-model="email" type="email" placeholder="tu@correo.com" required />
        </label>

        <p v-if="error" class="alert alert-error">{{ error }}</p>

        <button type="submit" class="submit-btn" :disabled="cargando">
          {{ cargando ? 'Enviando...' : 'Enviar código de 5 dígitos' }}
        </button>
      </form>

      <!-- Paso 2: Ingresar código de 5 dígitos -->
      <form v-else-if="paso === 2" class="auth-form" @submit.prevent="verificarCodigo">
        <p v-if="info" class="alert alert-success">{{ info }}</p>

        <div v-if="codigoDemo" class="demo-box">
          Código de prueba: <strong>{{ codigoDemo }}</strong>
        </div>

        <label class="field">
          <span>Código de 5 dígitos</span>
          <input
            v-model="codigo"
            class="code-input"
            type="text"
            inputmode="numeric"
            maxlength="5"
            placeholder="00000"
            required
          />
        </label>

        <p v-if="error" class="alert alert-error">{{ error }}</p>

        <button type="submit" class="submit-btn" :disabled="cargando">
          {{ cargando ? 'Verificando...' : 'Verificar código' }}
        </button>

        <div class="step-links">
          <button type="button" class="btn-secondary" :disabled="cargando" @click="enviarCodigo">
            Reenviar código
          </button>
          <button
            type="button"
            class="btn-secondary"
            @click="paso = 1; error = ''"
          >
            Cambiar correo
          </button>
        </div>
      </form>

      <!-- Paso 3: Nueva contraseña -->
      <form v-else-if="paso === 3" class="auth-form" @submit.prevent="guardarPassword">
        <label class="field">
          <span>Nueva contraseña</span>
          <input
            v-model="password"
            type="password"
            minlength="6"
            placeholder="Mínimo 6 caracteres"
            required
          />
        </label>

        <label class="field">
          <span>Confirmar nueva contraseña</span>
          <input
            v-model="confirmar"
            type="password"
            minlength="6"
            placeholder="Repite tu contraseña"
            required
          />
        </label>

        <p v-if="error" class="alert alert-error">{{ error }}</p>

        <button type="submit" class="submit-btn" :disabled="cargando">
          {{ cargando ? 'Guardando...' : 'Guardar nueva contraseña' }}
        </button>
      </form>

      <!-- Paso 4: Éxito -->
      <div v-else class="auth-form">
        <p class="alert alert-success">
          Contraseña actualizada correctamente. Ya puedes iniciar sesión.
        </p>
        <router-link to="/login" class="btn-login-link">Ir a iniciar sesión</router-link>
      </div>

      <p class="auth-foot">
        <router-link to="/login">← Volver a iniciar sesión</router-link>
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
  max-width: 430px;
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

.code-input {
  text-align: center;
  font-size: 1.6rem;
  font-weight: 700;
  letter-spacing: 0.45rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.demo-box {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fde68a;
  border-radius: var(--radius-sm);
  padding: 0.65rem 0.9rem;
  font-size: 0.9rem;
  text-align: center;
}

.step-links {
  display: flex;
  gap: 0.5rem;
}

.step-links button {
  flex: 1;
}

.submit-btn,
.btn-login-link {
  width: 100%;
  margin-top: 0.25rem;
}

.btn-login-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--primary);
  color: #fff;
  font-weight: 500;
  padding: 0.62rem 1rem;
  border-radius: var(--radius-sm);
}

.btn-login-link:hover {
  background: var(--primary-hover);
  text-decoration: none;
}

.auth-foot {
  margin: 1.15rem 0 0;
  text-align: center;
  font-size: 0.9rem;
  color: var(--text-muted);
}
</style>
