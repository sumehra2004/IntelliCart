import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000/api/v1',
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const userName = localStorage.getItem('userName')
  const userEmail = localStorage.getItem('userEmail')
  config.headers = config.headers || {}
  if (!(config.data instanceof FormData)) {
    config.headers['Content-Type'] = 'application/json'
  }
  // Simplified auth: identify the user by email on protected routes.
  if (userName && userEmail) config.headers['X-User-Email'] = userEmail
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.clear()
    window.dispatchEvent(new Event('nexuscart:unauthorized'))
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default api
