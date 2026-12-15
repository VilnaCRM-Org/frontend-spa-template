import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UIBackToMain from '@/components/ui-back-to-main';
import fullscreenDocs from '@stories/fullscreen-docs';

const meta: Meta<typeof UIBackToMain> = {
  title: 'Components/Navigation/UIBackToMain',
  component: UIBackToMain,
  tags: ['autodocs'],
  parameters: fullscreenDocs(
    'A "back to the main page" link for a page outside the main navigation. It wraps ' +
      'the ui-toolkit UiBackToMain with the localized label and a decorative arrow.'
  ),
};

export default meta;

export const Default: StoryObj<typeof UIBackToMain> = {};
