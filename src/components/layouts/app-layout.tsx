import styled from '@emotion/styled';
import { type ComponentType, type JSX, lazy, Suspense } from 'react';
import { Outlet } from 'react-router';

import styles from './app-layout.styles';
import footerLoader from './footer-loader';

function FooterUnavailable(): null {
  return null;
}

const UIFooter = lazy<ComponentType>(() =>
  footerLoader.load().catch(() => ({ default: FooterUnavailable }))
);

const Frame = styled('div')(styles.frame);

const Main = styled('main')(styles.main);

const FooterSlot = styled('div')(styles.footerSlot);

export default function AppLayout(): JSX.Element {
  return (
    <Frame>
      <Main tabIndex={-1}>
        <Outlet />
      </Main>
      <Suspense fallback={<FooterSlot aria-hidden="true" />}>
        <UIFooter />
      </Suspense>
    </Frame>
  );
}
