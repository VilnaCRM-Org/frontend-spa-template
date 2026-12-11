import styled from '@emotion/styled';
import Box from '@mui/material/Box';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import UIContainer from '@/components/ui-container';
import UIRouterTextLink from '@/components/ui-router-text-link';
import UITextLink from '@/components/ui-text-link';
import UITypography from '@/components/ui-typography';
import usePageTitle from '@/hooks/use-page-title';
import ROUTE_PATHS from '@/routes/route-paths';

import styles from './styles';

const Section = styled('section')(styles.section);
const SectionHeading = styled('h2')(styles.sectionHeading);
const Text = styled('p')(styles.description);
const Steps = styled('ol')(styles.list);
const Links = styled('ul')(styles.list);
const Command = styled('code')(styles.command);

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
      <SectionHeading id="home-getting-started">{t('home.getting_started.heading')}</SectionHeading>
      <Steps>
        {STEPS.map(({ labelKey, command }) => (
          <li key={labelKey}>
            {t(labelKey)} <Command>{command}</Command>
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
      <SectionHeading id="home-example">{t('home.example.heading')}</SectionHeading>
      <Text>
        {t('home.example.description')}{' '}
        <UIRouterTextLink to={ROUTE_PATHS.exampleList} variant="inline">
          {t('home.example.link')}
        </UIRouterTextLink>
      </Text>
    </Section>
  );
}

function DocumentationLinks(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-docs">
      <SectionHeading id="home-docs">{t('home.docs.heading')}</SectionHeading>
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

  return (
    <UIContainer>
      <Box sx={styles.content}>
        <UITypography component="h1" sx={styles.heading}>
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
