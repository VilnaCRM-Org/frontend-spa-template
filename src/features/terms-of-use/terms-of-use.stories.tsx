import type { Meta, StoryObj } from '@storybook/react-webpack5';

import TermsOfUse from '@/features/terms-of-use';
import legalPageStory from '@stories/legal-page-story';

const meta: Meta<typeof TermsOfUse> = {
  ...legalPageStory('/terms-of-use'),
  title: 'Pages/TermsOfUse',
  component: TermsOfUse,
  tags: ['autodocs'],
};

export default meta;

export const Default: StoryObj<typeof TermsOfUse> = {};
