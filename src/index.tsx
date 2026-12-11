import * as React from 'react';
import { createRoot } from 'react-dom/client';

import '@/styles/fonts.css';

import ErrorFallback from '@/components/error-boundary/error-fallback';
import errorPageLoader from '@/components/error-boundary/error-page-loader';
import UIErrorBoundary from '@/components/error-boundary/ui-error-boundary';
import ERROR_PAGE_FONT_FACES from '@/components/error-page/config/error-page-fonts';
import type { ErrorPageModule } from '@/components/types/error-page';
import runtimeConfigBootstrapGuard from '@/config/runtime/runtime-config-bootstrap-guard';
import BrowserConnectivityAdapter from '@/lib/connectivity/browser-connectivity-adapter';
import useConnectivityStore from '@/lib/connectivity/use-connectivity-store';
import FontFaceLoader from '@/lib/reliability/font-face-loader';
import pageReloadNavigator from '@/lib/reliability/page-reload-navigator';
import PostLoadPrefetcher from '@/lib/reliability/post-load-prefetcher';
import AppProviders from '@/providers/app-providers';
import muiThemeShellLoader from '@/providers/mui-theme/mui-theme-shell-loader';
import boundaryErrorReporter from '@/services/error-reporting/boundary-error-reporter';
import observabilityCore from '@/services/observability/observability-core';

import App from './app';
import i18n from './i18n';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error(i18n.t('root_element_missing'));
}

const root = createRoot(rootElement);

observabilityCore.init();
muiThemeShellLoader.load().catch(() => undefined);
new BrowserConnectivityAdapter(useConnectivityStore).attach(window);

const reloadPage = (): void => {
  pageReloadNavigator.reload();
};

const configError = runtimeConfigBootstrapGuard.check();

if (configError) {
  root.render(
    <ErrorFallback
      error={configError}
      recovery={runtimeConfigBootstrapGuard.recovery}
      reset={reloadPage}
      reload={reloadPage}
    />
  );
} else {
  root.render(
    <React.StrictMode>
      <UIErrorBoundary surface="app" reporter={boundaryErrorReporter}>
        <AppProviders>
          <App />
        </AppProviders>
      </UIErrorBoundary>
    </React.StrictMode>
  );
  new PostLoadPrefetcher<ErrorPageModule | void>({
    items: [errorPageLoader, new FontFaceLoader(document.fonts, ERROR_PAGE_FONT_FACES)],
  }).attach(window);
}
