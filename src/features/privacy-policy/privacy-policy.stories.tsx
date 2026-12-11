import type { Meta, StoryObj } from '@storybook/react-webpack5';

import PrivacyPolicy from '@/features/privacy-policy';
import { withMemoryRouter } from '@stories/router-decorators';

const meta: Meta<typeof PrivacyPolicy> = {
  title: 'Pages/PrivacyPolicy',
  component: PrivacyPolicy,
  tags: ['autodocs'],
  decorators: [withMemoryRouter('/privacy-policy')],
  parameters: {
    docs: {
      description: {
        component:
          'The `/privacy-policy` route: the shared legal placeholder page. In the app it renders ' +
          'inside AppLayout, between the main landmark and the footer.',
      },
    },
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof PrivacyPolicy>;

export const Default: Story = {};
