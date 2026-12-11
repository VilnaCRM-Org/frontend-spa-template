import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UILink from '@/components/ui-link';

const meta: Meta<typeof UILink> = {
  title: 'Components/Navigation/UILink',
  component: UILink,
  tags: ['autodocs'],
  args: {
    href: '/privacy-policy',
    children: 'Політика конфіденційності',
  },
  argTypes: {
    href: { control: 'text' },
  },
  parameters: {
    docs: {
      description: {
        component: 'MUI Link under the template link theme, used for the footer links.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof UILink>;

export const Default: Story = {};
