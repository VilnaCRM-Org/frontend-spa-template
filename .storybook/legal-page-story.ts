import type { Decorator, Parameters } from '@storybook/react-webpack5';

import fullscreenDocs from './fullscreen-docs';
import { withMemoryRouter } from './router-decorators';

const legalPageStory = (route: string): { decorators: Decorator[]; parameters: Parameters } => ({
  decorators: [withMemoryRouter(route)],
  parameters: fullscreenDocs(
    `The \`${route}\` route: the shared legal placeholder page. In the app it renders ` +
      'inside AppLayout, between the main landmark and the footer.'
  ),
});

export default legalPageStory;
