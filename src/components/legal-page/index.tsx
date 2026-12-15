import Box from '@mui/material/Box';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import LEGAL_PAGE_VARIANTS from '@/components/legal-page/config/legal-page-variants';
import type { LegalPageProps } from '@/components/types/legal-page';
import UIContainer from '@/components/ui-container';
import UIRouterTextLink from '@/components/ui-router-text-link';
import UITypography from '@/components/ui-typography';
import usePageTitle from '@/hooks/use-page-title';
import ROUTE_PATHS from '@/routes/route-paths';
import useFocusOnMount from '@/utils/use-focus-on-mount';

import styles from './styles';

export default function LegalPage({ variant }: LegalPageProps): JSX.Element {
  const { t } = useTranslation();
  const focusTitle = useFocusOnMount();
  const { titleKey, bodyKey } = LEGAL_PAGE_VARIANTS[variant];

  usePageTitle(titleKey);

  return (
    <UIContainer>
      <Box sx={styles.content}>
        <UITypography component="h1" tabIndex={-1} ref={focusTitle} sx={styles.heading}>
          {t(titleKey)}
        </UITypography>
        <UITypography sx={styles.body}>{t(bodyKey)}</UITypography>
        <UIRouterTextLink to={ROUTE_PATHS.home} variant="inline">
          {t('legal_page.back_home')}
        </UIRouterTextLink>
      </Box>
    </UIContainer>
  );
}
