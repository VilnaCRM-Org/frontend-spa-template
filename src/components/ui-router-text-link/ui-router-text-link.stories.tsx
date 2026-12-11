import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UIRouterTextLink from '@/components/ui-router-text-link';
import { withMemoryRouter } from '@stories/router-decorators';

const meta: Meta<typeof UIRouterTextLink> = {
  title: 'Components/Navigation/UIRouterTextLink',
  component: UIRouterTextLink,
  tags: ['autodocs'],
  decorators: [withMemoryRouter()],
  args: {
    to: '/example/example-list',
    children: 'Відкрити список прикладів',
    variant: 'inline',
  },
  argTypes: {
    to: { control: 'text' },
    variant: { control: 'inline-radio', options: ['standalone', 'inline'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'UITextLink for an in-app route. It renders the same anchor, with the href the ' +
          'router resolves for `to`, and turns a plain click into a client-side navigation, ' +
          'so the page is not reloaded. A modified click (Ctrl, Cmd, Shift, middle button) ' +
          'is left to the browser, so the link still opens in a new tab or window.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof UIRouterTextLink>;

export const Inline: Story = {};

export const Standalone: Story = {
  args: {
    to: '/',
    children: 'На головну',
    variant: 'standalone',
  },
};
