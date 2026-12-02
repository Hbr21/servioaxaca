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
    async login(email, password) {
      const { data } = await apiAuth.post('/login', { email, password })
      this.token = data.token
      this.usuario = data.usuario
      localStorage.setItem('token', data.token)
      localStorage.setItem('usuario', JSON.stringify(data.usuario))
    },
    async registrar(datos) {
      await apiAuth.post('/register', datos)
    },
    logout() {
      this.token = ''
      this.usuario = null
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
    },
  },
})