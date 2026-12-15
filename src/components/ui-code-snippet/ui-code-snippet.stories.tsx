import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UICodeSnippet from '@/components/ui-code-snippet';

const meta: Meta<typeof UICodeSnippet> = {
  title: 'Components/Typography/UICodeSnippet',
  component: UICodeSnippet,
  tags: ['autodocs'],
  args: {
    children: 'make new-module name=orders feature=order-list',
  },
  argTypes: {
    children: { control: 'text' },
  },
  parameters: {
    docs: {
      description: {
        component:
          'An inline command or code fragment inside running text. It renders a `<code>` ' +
          'element in a monospace face on the paper background, and wraps anywhere so a long ' +
          'command never forces the page to scroll sideways.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof UICodeSnippet>;

export const Command: Story = {};

export const LongCommand: Story = {
  args: {
    children: 'make lint && make test-unit-all && make test-integration && make lint-metrics',
  },
};
