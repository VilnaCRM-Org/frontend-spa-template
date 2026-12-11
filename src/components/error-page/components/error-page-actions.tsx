import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { useHref, useInRouterContext, useLinkClickHandler } from 'react-router';

import ERROR_PAGE_MEDIA from '@/components/error-page/config/error-page-media';
import ERROR_PAGE_VARIANTS, {
  ERROR_PAGE_ACTIONS_ID,
} from '@/components/error-page/config/error-page-variants';
import actionStyles from '@/components/error-page/styles/action-styles';
import type {
  ErrorPageHomeButtonProps,
  ErrorPageVariantProps,
} from '@/components/types/error-page';
import UIButton from '@/components/ui-button';
import ROUTE_PATHS from '@/routes/route-paths';

const styles = actionStyles.build();

function RoutedHomeButton({ appearance, stacked }: ErrorPageHomeButtonProps): JSX.Element {
  const { t } = useTranslation();
  const href = useHref(ROUTE_PATHS.home);
  const handleClick = useLinkClickHandler<HTMLButtonElement>(ROUTE_PATHS.home);

  return (
    <UIButton
      href={href}
      onClick={handleClick}
      variant={appearance}
      disableFocusRipple
      sx={[styles[appearance], stacked && styles.stacked]}
    >
      {t('error_page.actions.home')}
    </UIButton>
  );
}

function HomeButton({ appearance, stacked }: ErrorPageHomeButtonProps): JSX.Element {
  const { t } = useTranslation();

  if (useInRouterContext()) {
    return <RoutedHomeButton appearance={appearance} stacked={stacked} />;
  }

  return (
    <UIButton
      to={ROUTE_PATHS.home}
      variant={appearance}
      disableFocusRipple
      sx={[styles[appearance], stacked && styles.stacked]}
    >
      {t('error_page.actions.home')}
    </UIButton>
  );
}

function RequestAccessButton(): JSX.Element {
  const { t } = useTranslation();

  return (
    <UIButton
      variant="contained"
      aria-disabled="true"
      disableFocusRipple
      sx={[styles.contained, styles.stacked]}
    >
      {t('error_page.actions.request_access')}
    </UIButton>
  );
}

export default function ErrorPageActions({ variant }: ErrorPageVariantProps): JSX.Element {
  const stacked = useMediaQuery(ERROR_PAGE_MEDIA.mobile);
  const { homeAppearance, requestAccess } = ERROR_PAGE_VARIANTS[variant];
  const home = <HomeButton appearance={homeAppearance} stacked={requestAccess} />;
  const request = requestAccess ? <RequestAccessButton /> : null;

  return (
    <Box id={ERROR_PAGE_ACTIONS_ID} sx={styles.row}>
      {stacked ? request : home}
      {stacked ? home : request}
    </Box>
  );
}
