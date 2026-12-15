import type { Meta, StoryObj } from '@storybook/react-webpack5';

import LegalPage from '@/components/legal-page';
import { withMemoryRouter } from '@stories/router-decorators';

const meta: Meta<typeof LegalPage> = {
  title: 'Pages/LegalPage',
  component: LegalPage,
  tags: ['autodocs'],
  decorators: [withMemoryRouter()],
  args: { variant: 'privacyPolicy' },
  argTypes: {
    variant: { control: 'select', options: ['privacyPolicy', 'termsOfUse'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'The shared placeholder for the legal pages the footer links to: a focused heading ' +
          'named like the footer link, a paragraph a product replaces with its own text, and ' +
          'a link back to the home page. In the app it renders inside AppLayout.',
      },
    },
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof LegalPage>;

export const PrivacyPolicy: Story = {};

export const TermsOfUse: Story = {
  args: { variant: 'termsOfUse' },
};
