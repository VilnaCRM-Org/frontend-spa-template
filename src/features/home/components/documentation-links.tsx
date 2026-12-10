import styled from '@emotion/styled';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import styles from '../styles';

const Section = styled('section')(styles.section);
const Heading = styled('h2')(styles.sectionHeading);
const Links = styled('ul')(styles.list);
const DocLink = styled('a')(styles.link);

const REPOSITORY = 'https://github.com/VilnaCRM-Org/frontend-spa-template';

const DOCUMENTS = [
  { labelKey: 'home.docs.contributing', href: `${REPOSITORY}/blob/main/CONTRIBUTING.md` },
  { labelKey: 'home.docs.adr', href: `${REPOSITORY}/tree/main/docs/adr` },
  {
    labelKey: 'home.docs.storybook',
    href: 'https://vilnacrm-org.github.io/frontend-spa-template/',
  },
] as const;

export default function DocumentationLinks(): JSX.Element {
  const { t } = useTranslation();

  return (
    <Section aria-labelledby="home-docs">
      <Heading id="home-docs">{t('home.docs.heading')}</Heading>
      <Links>
        {DOCUMENTS.map(({ labelKey, href }) => (
          <li key={labelKey}>
            <DocLink href={href}>{t(labelKey)}</DocLink>
          </li>
        ))}
      </Links>
    </Section>
  );
}
