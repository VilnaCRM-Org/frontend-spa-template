import type { Meta, StoryObj } from '@storybook/react-webpack5';

import Home from '@/features/home';
import { withMemoryRouter } from '@stories/router-decorators';

const meta: Meta<typeof Home> = {
  title: 'Pages/Home',
  component: Home,
  tags: ['autodocs'],
  decorators: [withMemoryRouter()],
  parameters: {
    docs: {
      description: {
        component:
          'The landing page: a welcome heading, a getting-started list of make targets, a ' +
          'link to the example module and links to the project documentation. In the app ' +
          'it renders inside AppLayout, between the main landmark and the footer.',
      },
    },
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Home>;

export const Default: Story = {};
