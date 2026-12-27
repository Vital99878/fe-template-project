import type { Meta, StoryObj } from '@storybook/react-vite'

import { ColorGuide } from './Colors'

const meta = {
  title: 'Foundations',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Colors: Story = { render: () => <ColorGuide /> }
