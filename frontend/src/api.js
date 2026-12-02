import axios from 'axios'

function crearCliente(baseURL) {
  const cliente = axios.create({ baseURL })
  cliente.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  return cliente
}

export const apiProfesionales = crearCliente(import.meta.env.VITE_API_PROFESIONALES)
export const apiAuth = crearCliente(import.meta.env.VITE_API_AUTH)
export const apiSolicitudes = crearCliente(import.meta.env.VITE_API_SOLICITUDES)