import { useLayoutEffect } from 'react'
import type { Preview } from '@storybook/react-vite'

import { applyTheme } from '../src/shared/lib/theme'

import '../src/app/styles/index.css'

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Тема превью',
      toolbar: {
        title: 'Тема',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    function WithTheme(Story, { globals }) {
      const theme = globals.theme === 'dark' ? 'dark' : 'light'
      useLayoutEffect(() => applyTheme(theme), [theme])
      return Story()
    },
  ],
  parameters: {
    backgrounds: { disable: true },
    layout: 'centered',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
