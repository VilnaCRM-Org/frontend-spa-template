import type { Parameters } from '@storybook/react-webpack5';

const fullscreenDocs = (component: string): Parameters => ({
  docs: { description: { component } },
  layout: 'fullscreen',
});

export default fullscreenDocs;
