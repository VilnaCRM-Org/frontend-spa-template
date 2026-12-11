import { type JSX, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type {
  UIAsyncSectionHeadingProps,
  UIAsyncSectionProps,
} from '@/components/types/ui-async-section';
import UILiveStatus from '@/components/ui-live-status';
import UITypography from '@/components/ui-typography';
import useFocusOnMount from '@/utils/use-focus-on-mount';

function statusSuffix(isLoading: boolean, hasError: boolean, count: number): string {
  if (isLoading) {
    return 'loading';
  }
  if (hasError) {
    return 'error';
  }
  return count > 0 ? 'loaded' : 'empty';
}

function SectionHeading({ level, children }: UIAsyncSectionHeadingProps): JSX.Element {
  const focusHeading = useFocusOnMount();
  const isPageHeading = level === 'h1';

  return (
    <UITypography
      component={level}
      variant="h4"
      ref={isPageHeading ? focusHeading : undefined}
      tabIndex={isPageHeading ? -1 : undefined}
      sx={{ '&:focus': { outline: 'none' } }}
    >
      {children}
    </UITypography>
  );
}

export default function UIAsyncSection({
  namespace,
  isLoading,
  hasError,
  count,
  children,
  headingLevel = 'h1',
}: UIAsyncSectionProps): JSX.Element {
  const { t } = useTranslation();
  const [announce, setAnnounce] = useState(false);
  const status = t(`${namespace}.${statusSuffix(isLoading, hasError, count)}`);
  const isReady = !isLoading && !hasError && count > 0;

  useEffect(
    () => {
      setAnnounce(true);
    },
    // Stryker disable next-line ArrayDeclaration: equivalent, deps stay Object.is-equal
    []
  );

  return (
    <section>
      <SectionHeading level={headingLevel}>{t(`${namespace}.title`)}</SectionHeading>
      {isReady ? children : <UITypography>{status}</UITypography>}
      <UILiveStatus message={announce ? status : ''} />
    </section>
  );
}
