import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'

import { initApi } from '@/app/providers/initApi'

import { resetMswState } from '@/shared/api/msw'

import { server } from '../shared/api/msw/server'

beforeAll(() => {
  initApi()
  resetMswState()
  server.listen({ onUnhandledRequest: 'error' })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  resetMswState()
})

afterAll(() => server.close())
