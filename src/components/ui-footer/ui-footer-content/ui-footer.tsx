import { Box, SvgIcon } from '@mui/material';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useHref, useInRouterContext, useLinkClickHandler } from 'react-router';

import type { UIFooterLinkProps } from '@/components/types/ui-footer';
import UILink from '@/components/ui-link';
import UITypography from '@/components/ui-typography';
import ROUTE_PATHS from '@/routes/route-paths';

import { ReactComponent as VilnaLogo } from '../../../assets/icons/logo/vilna-logo.svg';

import styles from './styles';

function RoutedFooterLink({ to, label }: UIFooterLinkProps): React.ReactElement {
  const href = useHref(to);
  const handleClick = useLinkClickHandler<HTMLAnchorElement>(to);

  return (
    <UILink href={href} onClick={handleClick} sx={styles.uiLinkTypography}>
      <UITypography>{label}</UITypography>
    </UILink>
  );
}

function FooterLink({ to, label }: UIFooterLinkProps): React.ReactElement {
  if (useInRouterContext()) {
    return <RoutedFooterLink to={to} label={label} />;
  }

  return (
    <UILink href={to} sx={styles.uiLinkTypography}>
      <UITypography>{label}</UITypography>
    </UILink>
  );
}

export default function UIFooterContent(): React.ReactElement {
  const { t } = useTranslation();

  return (
    <Box sx={styles.footerDesktopWrapper}>
      <SvgIcon component={VilnaLogo} inheritViewBox sx={styles.footerLogo} />

      <Box component="nav" aria-label={t('footer.nav_label')} sx={styles.uiInfoWrapper}>
        <FooterLink to={ROUTE_PATHS.privacyPolicy} label={t('footer.privacy')} />
        <FooterLink to={ROUTE_PATHS.termsOfUse} label={t('footer.usage_policy')} />
      </Box>
    </Box>
  );
}
