import { endpoints } from '../endpoints'

import {
  getMockConfig,
  resetMockConfig,
  scenario,
  setDefaultScenario,
  setEndpointScenario,
} from './mockConfig'
import { getMe, resetMswState, setMe } from './state'

export function exposeMswDevTools() {
  if (!import.meta.env.DEV) return
  Object.assign(window, {
    __msw: {
      get: getMockConfig,
      reset: resetMockConfig,
      setDefault: setDefaultScenario,
      setEndpoint: setEndpointScenario,
      state: {
        getMe,
        setMe,
        reset: resetMswState,
      },
      // Сохраняем существующие команды консоли window.__msw.api.
      api: endpoints,
      scenario,
    },
  })
}
