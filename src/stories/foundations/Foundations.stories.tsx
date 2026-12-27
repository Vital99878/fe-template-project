import type { Meta, StoryObj } from '@storybook/react-vite'

import { BreakpointsGuide, LayersGuide, MotionGuide, OpacityGuide } from './Behavior'
import { ColorGuide } from './Colors'
import { SizingGuide, SpacingGuide, SurfaceGuide, TypographyGuide } from './Scales'

const meta = {
  title: 'Foundations',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Colors: Story = { render: () => <ColorGuide /> }
export const Typography: Story = { render: () => <TypographyGuide /> }
export const Spacing: Story = { render: () => <SpacingGuide /> }
export const Radius: Story = { render: () => <SurfaceGuide kind="radius" /> }
export const Shadows: Story = { render: () => <SurfaceGuide kind="shadows" /> }
export const Sizing: Story = { render: () => <SizingGuide /> }
export const Motion: Story = { render: () => <MotionGuide /> }
export const Opacity: Story = { render: () => <OpacityGuide /> }
export const Layers: Story = { render: () => <LayersGuide /> }
export const Breakpoints: Story = { render: () => <BreakpointsGuide /> }
