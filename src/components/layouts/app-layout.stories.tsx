import type { Meta, StoryObj } from '@storybook/react-webpack5';
import type { JSX } from 'react';

import AppLayout from '@/components/layouts/app-layout';
import UIContainer from '@/components/ui-container';
import UITypography from '@/components/ui-typography';
import { DataRouterStory } from '@stories/router-decorators';

function PlaceholderPage(): JSX.Element {
  return (
    <UIContainer>
      <UITypography component="h1" variant="h4">
        Сторінка застосунку
      </UITypography>
      <UITypography>Тут рендериться сторінка, на яку веде маршрут.</UITypography>
    </UIContainer>
  );
}

function AppLayoutStory(): JSX.Element {
  return (
    <DataRouterStory
      routes={[
        { element: <AppLayout />, children: [{ index: true, element: <PlaceholderPage /> }] },
      ]}
    />
  );
}

const meta: Meta<typeof AppLayoutStory> = {
  title: 'Components/Layout/AppLayout',
  component: AppLayoutStory,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The page frame every routed page renders in: the main landmark holding the route ' +
          'outlet, followed by the lazily loaded footer.',
      },
    },
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof AppLayoutStory>;

export const Default: Story = {};
