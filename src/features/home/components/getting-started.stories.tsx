import type { Meta, StoryObj } from '@storybook/react-webpack5';

import GettingStarted from './getting-started';

const meta: Meta<typeof GettingStarted> = {
  title: 'Pages/Home/GettingStarted',
  component: GettingStarted,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'The numbered first steps after cloning, each with the make target it runs.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof GettingStarted>;

export const Default: Story = {};
