import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UIFooter from '@/components/ui-footer';
import fullscreenDocs from '@stories/fullscreen-docs';

const meta: Meta<typeof UIFooter> = {
  title: 'Components/Layout/UIFooter',
  component: UIFooter,
  tags: ['autodocs'],
  parameters: fullscreenDocs(
    'The page footer landmark: the Vilna logo and the privacy and terms links inside the ' +
      'layout container. AppLayout loads it lazily; the error pages render it directly.'
  ),
};

export default meta;

export const Default: StoryObj<typeof UIFooter> = {};

export const Mobile: StoryObj<typeof UIFooter> = {
  globals: { viewport: { value: 'xs', isRotated: false } },
};
