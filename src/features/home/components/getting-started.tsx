import styled from '@emotion/styled';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import styles from '../styles';

const Section = styled('section')(styles.section);
const Heading = styled('h2')(styles.sectionHeading);
const Steps = styled('ol')(styles.list);
const Command = styled('code')(styles.command);

const STEPS = [
  { labelKey: 'home.getting_started.start', command: 'make start' },
  { labelKey: 'home.getting_started.module', command: 'make new-module name=… feature=…' },
  { labelKey: 'home.getting_started.verify', command: 'make lint && make test-unit-all' },
] as const;

export default function GettingStarted(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-getting-started">
      <Heading id="home-getting-started">{t('home.getting_started.heading')}</Heading>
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
