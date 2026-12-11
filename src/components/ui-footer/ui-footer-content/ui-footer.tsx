import { Box, SvgIcon } from '@mui/material';
import * as React from 'react';
import { useTranslation } from 'react-i18next';

import UILink from '@/components/ui-link';
import UITypography from '@/components/ui-typography';
import ROUTE_PATHS from '@/routes/route-paths';

import { ReactComponent as VilnaLogo } from '../../../assets/icons/logo/vilna-logo.svg';

import styles from './styles';

export default function UIFooterContent(): React.ReactElement {
  const { t } = useTranslation();

  return (
    <Box sx={styles.footerDesktopWrapper}>
      <SvgIcon component={VilnaLogo} inheritViewBox sx={styles.footerLogo} />

      <Box component="nav" aria-label={t('footer.nav_label')} sx={styles.uiInfoWrapper}>
        <UILink href={ROUTE_PATHS.privacyPolicy} sx={styles.uiLinkTypography}>
          <UITypography>{t('footer.privacy')}</UITypography>
        </UILink>

        <UILink href={ROUTE_PATHS.termsOfUse} sx={styles.uiLinkTypography}>
          <UITypography>{t('footer.usage_policy')}</UITypography>
        </UILink>
      </Box>
    </Box>
  );
}
