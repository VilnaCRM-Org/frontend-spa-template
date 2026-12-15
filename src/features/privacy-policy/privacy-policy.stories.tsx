import type { Meta, StoryObj } from '@storybook/react-webpack5';

import PrivacyPolicy from '@/features/privacy-policy';
import legalPageStory from '@stories/legal-page-story';

const meta: Meta<typeof PrivacyPolicy> = {
  ...legalPageStory('/privacy-policy'),
  title: 'Pages/PrivacyPolicy',
  component: PrivacyPolicy,
  tags: ['autodocs'],
};

export default meta;

export const Default: StoryObj<typeof PrivacyPolicy> = {};
