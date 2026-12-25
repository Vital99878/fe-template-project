import { http, passthrough } from 'msw'
import { setupWorker } from 'msw/browser'

import { handlers } from './handlers'

export const worker = setupWorker(
  // Devtools пересылает предупреждения MSW по этому же адресу.
  http.post('/__tsd/console-pipe', () => passthrough()),
  ...handlers,
)
