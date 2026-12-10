import type { Meta, StoryObj } from '@storybook/react-webpack5';

import { withMemoryRouter } from '@stories/router-decorators';

import ExampleModule from './example-module';

const meta: Meta<typeof ExampleModule> = {
  title: 'Pages/Home/ExampleModule',
  component: ExampleModule,
  tags: ['autodocs'],
  decorators: [withMemoryRouter()],
  parameters: {
    docs: {
      description: {
        component: 'A link to the example module the template ships, routed client-side.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof ExampleModule>;

export const Default: Story = {};
