import type { Meta, StoryObj } from '@storybook/react-webpack5';

import BootstrapRoot from '@/components/bootstrap-root';

const noop = (): undefined => undefined;

const meta: Meta<typeof BootstrapRoot> = {
  title: 'Components/BootstrapRoot',
  component: BootstrapRoot,
  tags: ['autodocs'],
  args: {
    reload: noop,
    children: <p>The application tree renders here.</p>,
  },
  parameters: {
    docs: {
      description: {
        component:
          'Startup gate in front of the application tree. When the runtime config block fails ' +
          'to load, it renders the fatal bootstrap ErrorFallback with a Reload action instead ' +
          'of mounting the app.',
      },
    },
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof BootstrapRoot>;

export const Healthy: Story = {
  args: { configError: undefined },
};

export const ConfigError: Story = {
  args: { configError: new Error('Malformed runtime config') },
};
