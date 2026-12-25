import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'

import { initApi } from '@/app/providers/initApi'

import { resetMswState } from '@/shared/api/msw'

import { resetMockConfig } from '../shared/api/msw/mockConfig'
import { server } from '../shared/api/msw/server'

function resetMocks() {
  resetMockConfig()
  resetMswState()
}

beforeAll(() => {
  initApi()
  resetMocks()
  server.listen({ onUnhandledFrame: 'error' })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  resetMocks()
})

afterAll(() => server.close())
