import type { Meta, StoryObj } from '@storybook/react-webpack5';

import ExampleListPanel from '.';

const meta: Meta<typeof ExampleListPanel> = {
  title: 'Modules/Example/ExampleListPanel',
  component: ExampleListPanel,
  tags: ['autodocs'],
  args: {
    items: [
      { id: '1', title: 'Перший запис' },
      { id: '2', title: 'Другий запис' },
    ],
    isLoading: false,
    hasError: false,
  },
};

export default meta;

type Story = StoryObj<typeof ExampleListPanel>;

export const Loaded: Story = {};

export const Empty: Story = { args: { items: [] } };

export const Loading: Story = { args: { items: [], isLoading: true } };

export const Failed: Story = { args: { items: [], hasError: true } };
