import { defineStore } from 'pinia'
import { apiAuth } from '../api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    usuario: JSON.parse(localStorage.getItem('usuario') || 'null'),
  }),
  getters: {
    logueado: (state) => !!state.token,
  },
  actions: {
    guardarSesion(token, usuario) {
      this.token = token
      this.usuario = usuario
      localStorage.setItem('token', token)
      localStorage.setItem('usuario', JSON.stringify(usuario))
    },
    async login(email, password) {
      const { data } = await apiAuth.post('/login', { email, password })
      this.guardarSesion(data.token, data.usuario)
    },
    async registrar(datos) {
      await apiAuth.post('/register', datos)
    },
    async cargarPerfil() {
      if (!this.token) return
      const { data } = await apiAuth.get('/me')
      this.usuario = data
      localStorage.setItem('usuario', JSON.stringify(data))
    },
    async actualizarPerfil(datos) {
      const { data } = await apiAuth.put('/me', datos)
      this.guardarSesion(data.token, data.usuario)
      return data.usuario
    },
    logout() {
      this.token = ''
      this.usuario = null
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
    },
  },
})
