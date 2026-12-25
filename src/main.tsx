import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'

import { App } from '@/app/App'
import { initApi } from '@/app/providers/initApi'

import reportWebVitals from '@/shared/lib/reportWebVitals'

import '@/app/styles/index.css'

async function bootstrap() {
  initApi()
  if (import.meta.env.DEV && import.meta.env.VITE_MSW === 'on') {
    const { startMsw } = await import('@/shared/api/msw')
    await startMsw()
  }

  const rootElement = document.getElementById('app')
  if (rootElement && !rootElement.innerHTML) {
    ReactDOM.createRoot(rootElement).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  }

  reportWebVitals()
}

bootstrap()
  .then(() => console.log('Project is started'))
  .catch((e) => {
    console.error('Bootstrap failed:', e)
  })
