import type { JSX } from 'react';
import { useHref, useLinkClickHandler } from 'react-router';

import type { RouterTextLinkProps } from '@/components/types/ui-text-link';
import UITextLink from '@/components/ui-text-link';

export default function UIRouterTextLink({
  to,
  children,
  variant,
}: RouterTextLinkProps): JSX.Element {
  const href = useHref(to);
  const handleClick = useLinkClickHandler<HTMLAnchorElement>(to);

  return (
    <UITextLink href={href} variant={variant} onClick={handleClick}>
      {children}
    </UITextLink>
  );
}
