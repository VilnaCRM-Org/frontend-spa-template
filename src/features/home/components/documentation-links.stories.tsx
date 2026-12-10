import type { Meta, StoryObj } from '@storybook/react-webpack5';

import DocumentationLinks from './documentation-links';

const meta: Meta<typeof DocumentationLinks> = {
  title: 'Pages/Home/DocumentationLinks',
  component: DocumentationLinks,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Links to the contributing guide, the ADR index and the published Storybook catalogue.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof DocumentationLinks>;

export const Default: Story = {};
