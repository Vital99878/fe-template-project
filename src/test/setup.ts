import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'

import { initApi } from '@/shared/api/init'
import { resetMockConfig, resetMswState, server } from '@/shared/api/msw/testing'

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
