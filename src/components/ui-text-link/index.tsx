import UiLink from '@vilnacrm/ui-toolkit/ui-link';
import React from 'react';

import type { TextLinkProps } from '@/components/types/ui-text-link';

import styles from './styles';

export default function UITextLink({
  href,
  children,
  variant = 'standalone',
  onClick,
}: TextLinkProps): React.ReactElement {
  const { tone, underline, responsiveSize, sx } = styles[variant];

  return (
    <UiLink
      href={href}
      appearance="text"
      tone={tone}
      underline={underline}
      responsiveSize={responsiveSize}
      onClick={onClick}
      sx={sx}
    >
      {children}
    </UiLink>
  );
}
