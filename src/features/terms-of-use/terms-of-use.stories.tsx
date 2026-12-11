import type { Meta, StoryObj } from '@storybook/react-webpack5';

import TermsOfUse from '@/features/terms-of-use';
import { withMemoryRouter } from '@stories/router-decorators';

const meta: Meta<typeof TermsOfUse> = {
  title: 'Pages/TermsOfUse',
  component: TermsOfUse,
  tags: ['autodocs'],
  decorators: [withMemoryRouter('/terms-of-use')],
  parameters: {
    docs: {
      description: {
        component:
          'The `/terms-of-use` route: the shared legal placeholder page. In the app it renders ' +
          'inside AppLayout, between the main landmark and the footer.',
      },
    },
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof TermsOfUse>;

export const Default: Story = {};
