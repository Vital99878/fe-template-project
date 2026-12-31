import axios from 'axios'

const baseURL: unknown = import.meta.env.VITE_API_BASE_URL

export const httpClient = axios.create({
  baseURL: typeof baseURL === 'string' ? baseURL : '',
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
  },
})
