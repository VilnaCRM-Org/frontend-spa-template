import type { Meta, StoryObj } from '@storybook/react-webpack5';
import { type JSX, useEffect, useState } from 'react';

import UIOfflineNotice from '@/components/ui-offline-notice';

function ReconnectingNotice(): JSX.Element {
  const [online, setOnline] = useState(false);

  useEffect(() => setOnline(true), []);

  return <UIOfflineNotice id="offline-notice" online={online} />;
}

const meta: Meta<typeof UIOfflineNotice> = {
  title: 'Components/Feedback/UIOfflineNotice',
  component: UIOfflineNotice,
  tags: ['autodocs'],
  args: {
    id: 'offline-notice',
    online: false,
  },
  argTypes: {
    online: { control: 'boolean', description: 'Whether the browser reports a network' },
    live: { control: 'boolean', description: 'Whether the notice is its own status region' },
    id: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A connectivity notice for any form or action that needs the network (issue #147). ' +
          'Its text is the offline copy ' +
          'while offline, the "connection restored" copy for five seconds after a ' +
          'reconnection, and nothing otherwise. By default (`live`) the element is an ' +
          'always-mounted `role="status"` region whose text change is announced. With ' +
          '`live={false}` it renders the same text without a role, for a control that ' +
          'reads it through its own `aria-describedby` instead, so the ' +
          'change is not announced twice. Flip the ' +
          '`online` control from off to on to see the restored message.',
      },
      story: { inline: false },
    },
  },
};

export default meta;

type Story = StoryObj<typeof UIOfflineNotice>;

export const Offline: Story = {};

export const Online: Story = {
  args: { online: true },
  parameters: {
    docs: {
      description: {
        story: 'A fresh mount that is already online announces nothing and paints nothing.',
      },
    },
  },
};

export const Restored: Story = {
  render: () => <ReconnectingNotice />,
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        story:
          'The notice mounts offline and reconnects at once, so it shows the "connection ' +
          'restored" copy, which clears after five seconds. Remount the story to see it again.',
      },
    },
  },
};

export const Inline: Story = {
  args: { live: false, online: false },
  parameters: {
    docs: {
      description: {
        story:
          'The standalone offline copy without a status role. The control it blocks points ' +
          '`aria-describedby` at it, so the copy is read with that control and announced once.',
      },
    },
  },
};
