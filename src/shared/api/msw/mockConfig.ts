import type { AnyEndpoint } from '../endpoint'

export const scenario = {
  forbidden: 'forbidden',
  happy: 'happy',
  networkError: 'networkError',
  serverError: 'serverError',
  timeout: 'timeout',
  unauthorized: 'unauthorized',
} as const

export type MockScenario = keyof typeof scenario

export type EndpointKey = string

export type MockConfig = {
  defaultScenario: MockScenario
  endpoints: Record<EndpointKey, MockScenario>
}

const STORAGE_KEY = 'msw:config'

const defaultConfig: MockConfig = {
  defaultScenario: 'happy',
  endpoints: {},
}

let config: MockConfig = loadFromStorage() ?? defaultConfig

function isScenario(value: unknown): value is MockScenario {
  return typeof value === 'string' && Object.hasOwn(scenario, value)
}

function isMockConfig(value: unknown): value is MockConfig {
  return (
    typeof value === 'object' &&
    value !== null &&
    'defaultScenario' in value &&
    isScenario(value.defaultScenario) &&
    'endpoints' in value &&
    typeof value.endpoints === 'object' &&
    value.endpoints !== null &&
    !Array.isArray(value.endpoints) &&
    Object.values(value.endpoints).every(isScenario)
  )
}

function loadFromStorage(): MockConfig | null {
  // в тестах/SSR localStorage может отсутствовать
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const saved: unknown = JSON.parse(raw)
    return isMockConfig(saved) ? saved : null
  } catch {
    return null
  }
}

function saveToStorage() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    // ignore
  }
}

export function endpointKey(endpoint: AnyEndpoint): EndpointKey {
  return `${endpoint.method} ${endpoint.path}`
}

export function getMockConfig(): MockConfig {
  return config
}

export function setMockConfig(next: MockConfig) {
  config = next
  saveToStorage()
}

export function resetMockConfig() {
  config = { ...defaultConfig }
  saveToStorage()
}

export function setDefaultScenario(s: MockScenario) {
  config = { ...config, defaultScenario: s }
  saveToStorage()
}

export function setEndpointScenario(endpoint: AnyEndpoint, s?: MockScenario) {
  const key = endpointKey(endpoint)
  const endpoints = { ...config.endpoints }

  if (!s) delete endpoints[key]
  else endpoints[key] = s

  config = { ...config, endpoints }
  saveToStorage()
}

export function resolveScenario(endpoint: AnyEndpoint): MockScenario {
  const key = endpointKey(endpoint)
  return config.endpoints[key] ?? config.defaultScenario
}
