import type { Meta, StoryObj } from '@storybook/react-webpack5';

import UITextLink from '@/components/ui-text-link';

const meta: Meta<typeof UITextLink> = {
  title: 'Components/Navigation/UITextLink',
  component: UITextLink,
  tags: ['autodocs'],
  args: {
    href: '/',
    children: 'На головну',
  },
  argTypes: {
    href: { control: 'text' },
    variant: { control: 'inline-radio', options: ['standalone', 'inline'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A text link over the ui-toolkit UiLink with appearance="text". The default inline ' +
          'variant is for a link inside body text or a list: it takes the surrounding type, ' +
          'the accessible #0074B5 tone (5.04:1 on white) and an underline, so it is told ' +
          'apart from the text by more than colour. The standalone variant is the brand link: ' +
          'Golos 15/18, 18 px DemiBold from 768 to 1439 px, #1EAEFF and no underline. The ' +
          "brand tone is 2.45:1 on white, under WCAG 1.4.3, by the product owner's choice " +
          '(toolkit DEV-67), so a page opts into it by name.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof UITextLink>;

export const Default: Story = {
  args: {
    href: 'https://github.com/VilnaCRM-Org/frontend-spa-template/blob/main/CONTRIBUTING.md',
    children: 'Посібник для учасників',
  },
};

export const Standalone: Story = {
  args: { variant: 'standalone' },
};
