import { type JSX, Suspense } from 'react';
import { Outlet } from 'react-router';

import RouteFallback from '@/components/route-fallback';

import useDocumentLocale from './use-document-locale';

export default function RootLayout(): JSX.Element {
  useDocumentLocale();
  return (
    <Suspense fallback={<RouteFallback />}>
      <Outlet />
    </Suspense>
  );
}
