import styled from '@emotion/styled';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import styles from '../styles';

const Section = styled('section')(styles.section);
const Heading = styled('h2')(styles.sectionHeading);
const Text = styled('p')(styles.description);
const ExampleLink = styled(Link)(styles.link);

const EXAMPLE_LIST_PATH = '/example/example-list';

export default function ExampleModule(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-example">
      <Heading id="home-example">{t('home.example.heading')}</Heading>
      <Text>
        {t('home.example.description')}{' '}
        <ExampleLink to={EXAMPLE_LIST_PATH}>{t('home.example.link')}</ExampleLink>
      </Text>
    </Section>
  );
}
