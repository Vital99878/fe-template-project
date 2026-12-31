import { expect, it, vi } from 'vitest'

import reportWebVitals from './reportWebVitals'

vi.mock('web-vitals', () => ({
  onCLS() {
    throw new Error('Нет доступа к метрикам')
  },
}))

it('обрабатывает отказ подключения метрик без необработанного Promise', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  try {
    reportWebVitals(vi.fn())
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith('Не удалось подключить метрики', expect.any(Error)),
    )
    expect(log).toHaveBeenCalledOnce()
  } finally {
    log.mockRestore()
  }
})
