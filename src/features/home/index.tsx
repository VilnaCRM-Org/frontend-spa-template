import styled from '@emotion/styled';
import Box from '@mui/material/Box';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import UICodeSnippet from '@/components/ui-code-snippet';
import UIContainer from '@/components/ui-container';
import UIRouterTextLink from '@/components/ui-router-text-link';
import UITextLink from '@/components/ui-text-link';
import UITypography from '@/components/ui-typography';
import usePageTitle from '@/hooks/use-page-title';
import ROUTE_PATHS from '@/routes/route-paths';
import useFocusOnMount from '@/utils/use-focus-on-mount';

import styles from './styles';

const Section = styled('section')(styles.section);
const Steps = styled('ol')(styles.list);
const Links = styled('ul')(styles.list);

const REPOSITORY = 'https://github.com/VilnaCRM-Org/frontend-spa-template';

const STEPS = [
  { labelKey: 'home.getting_started.start', command: 'make start' },
  {
    labelKey: 'home.getting_started.module',
    command: 'make new-module name=orders feature=order-list',
  },
  { labelKey: 'home.getting_started.verify', command: 'make lint && make test-unit-all' },
] as const;

const DOCUMENTS = [
  { labelKey: 'home.docs.contributing', href: `${REPOSITORY}/blob/main/CONTRIBUTING.md` },
  { labelKey: 'home.docs.adr', href: `${REPOSITORY}/tree/main/docs/adr` },
  {
    labelKey: 'home.docs.storybook',
    href: 'https://vilnacrm-org.github.io/frontend-spa-template/',
  },
] as const;

function GettingStarted(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-getting-started">
      <UITypography component="h2" id="home-getting-started" sx={styles.sectionHeading}>
        {t('home.getting_started.heading')}
      </UITypography>
      <Steps>
        {STEPS.map(({ labelKey, command }) => (
          <li key={labelKey}>
            {t(labelKey)} <UICodeSnippet>{command}</UICodeSnippet>
          </li>
        ))}
      </Steps>
    </Section>
  );
}

function ExampleModule(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-example">
      <UITypography component="h2" id="home-example" sx={styles.sectionHeading}>
        {t('home.example.heading')}
      </UITypography>
      <UITypography sx={styles.description}>
        {t('home.example.description')}{' '}
        <UIRouterTextLink to={ROUTE_PATHS.exampleList} variant="inline">
          {t('home.example.link')}
        </UIRouterTextLink>
      </UITypography>
    </Section>
  );
}

function DocumentationLinks(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-docs">
      <UITypography component="h2" id="home-docs" sx={styles.sectionHeading}>
        {t('home.docs.heading')}
      </UITypography>
      <Links>
        {DOCUMENTS.map(({ labelKey, href }) => (
          <li key={labelKey}>
            <UITextLink href={href} variant="inline">
              {t(labelKey)}
            </UITextLink>
          </li>
        ))}
      </Links>
    </Section>
  );
}

export default function Home(): JSX.Element {
  usePageTitle('home.title');
  const { t } = useTranslation();
  const focusHeading = useFocusOnMount();

  return (
    <UIContainer>
      <Box sx={styles.content}>
        <UITypography component="h1" tabIndex={-1} ref={focusHeading} sx={styles.heading}>
          {t('home.heading')}
        </UITypography>
        <UITypography sx={styles.description}>{t('home.description')}</UITypography>
        <GettingStarted />
        <ExampleModule />
        <DocumentationLinks />
      </Box>
    </UIContainer>
  );
}
