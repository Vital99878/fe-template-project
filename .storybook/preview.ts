// .storybook/preview.ts
import type { Preview } from '@storybook/react-vite'

import '../src/app/styles/index.css'

const preview: Preview = {
  parameters: {
    // Параметры можно расширять позже (themes, backgrounds и т.д.)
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
