import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import type { Preview } from '@storybook/react-webpack5';
import type { JSX } from 'react';
import type { ViewportMap } from 'storybook/viewport';

import i18next from '../src/i18n';
import theme from '../src/styles/theme';
import '../src/styles/fonts.css';

export const i18nInitPromise = i18next.isInitialized
  ? Promise.resolve()
  : new Promise<void>((resolve) => {
      i18next.on('initialized', () => resolve());
    });

const customViewports: ViewportMap = {
  xs: {
    name: 'XS (320)',
    styles: { width: '320px', height: '568px' },
    type: 'mobile',
  },
  sm: {
    name: 'SM (480)',
    styles: { width: '480px', height: '800px' },
    type: 'mobile',
  },
  md: {
    name: 'MD (768)',
    styles: { width: '768px', height: '1024px' },
    type: 'tablet',
  },
  lg: {
    name: 'LG (1024)',
    styles: { width: '1024px', height: '768px' },
    type: 'desktop',
  },
  xl: {
    name: 'XL (1440)',
    styles: { width: '1440px', height: '900px' },
    type: 'desktop',
  },
};

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      options: customViewports,
    },
  },
  initialGlobals: {
    viewport: { value: 'lg', isRotated: false },
  },
  loaders: [
    async (): Promise<Record<string, never>> => {
      await i18nInitPromise;
      document.documentElement.lang = i18next.language;
      return {};
    },
  ],
  decorators: [
    (Story): JSX.Element => (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Story />
      </ThemeProvider>
    ),
  ],
};

export default preview;
