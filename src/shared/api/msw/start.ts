import { http } from 'msw/http'
import { passthrough } from 'msw/utils/passthrough'

import { resetUsersDb } from './db/usersDb'
import { exposeMswDevTools } from './devTools'
import { handlers } from './handlers'

export async function startMsw() {
  if (!import.meta.env.DEV || import.meta.env.VITE_MSW !== 'on') return

  const { network } = await import('virtual:msw')

  exposeMswDevTools()
  resetUsersDb(40)
  network.configure({
    handlers: [
      // Devtools отправляет сюда и предупреждения MSW. Пропускаем их без нового предупреждения.
      http.post('/__tsd/console-pipe', () => passthrough()),
      ...handlers,
      // При перезагрузке страницы MSW 3 видит и запрос HTML у Vite.
      http.get(
        ({ request }) => request.mode === 'navigate',
        () => passthrough(),
      ),
    ],
    onUnhandledFrame: 'warn',
  })
  await network.enable()
}
