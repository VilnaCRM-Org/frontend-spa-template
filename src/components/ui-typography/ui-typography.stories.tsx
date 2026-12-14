import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UITypography from '@/components/ui-typography';

const meta: Meta<typeof UITypography> = {
  title: 'Components/Typography/UITypography',
  component: UITypography,
  tags: ['autodocs'],
  args: {
    children: 'Welcome to the template',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button'],
    },
    component: { control: false },
    children: { control: 'text' },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Text primitive from @vilnacrm/ui-toolkit rendered with `inheritTheme`, so it uses ' +
          'the variants of the app theme in `src/styles/theme.ts`. `variant` sets the look and ' +
          '`component` the element, which is how a heading keeps the right level whatever its ' +
          'size.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof UITypography>;

export const Heading: Story = {
  args: { variant: 'h4', component: 'h2' },
};

export const SmallHeading: Story = {
  args: { variant: 'h6', component: 'h3' },
};

export const ButtonText: Story = {
  args: { variant: 'button', component: 'span' },
};
