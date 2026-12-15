import type { MouseEventHandler, ReactNode } from 'react';

export type TextLinkVariant = 'standalone' | 'inline';

export interface TextLinkProps {
  href: string;
  children: ReactNode;
  variant?: TextLinkVariant | undefined;
  onClick?: MouseEventHandler<HTMLAnchorElement> | undefined;
}

export interface RouterTextLinkProps {
  to: string;
  children: ReactNode;
  variant?: TextLinkVariant | undefined;
}
