import styled from '@emotion/styled';
import type { JSX } from 'react';

import type { UICodeSnippetProps } from '@/components/types/ui-code-snippet';

import styles from './styles';

const Code = styled('code')(styles);

export default function UICodeSnippet({ children }: UICodeSnippetProps): JSX.Element {
  return <Code>{children}</Code>;
}
