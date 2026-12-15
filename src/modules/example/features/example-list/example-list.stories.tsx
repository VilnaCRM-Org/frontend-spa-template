import type { Meta, StoryObj } from '@storybook/react-webpack5';

import ExampleList from '.';

const meta: Meta<typeof ExampleList> = {
  title: 'Modules/Example/ExampleList',
  component: ExampleList,
};

export default meta;

type Story = StoryObj<typeof ExampleList>;

export const Page: Story = {};
