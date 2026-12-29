import { httpClient } from './httpClient'
import { attachInterceptors } from './interceptors'

let initialized = false

export function initApi() {
  if (initialized) return
  attachInterceptors(httpClient)
  initialized = true
}
