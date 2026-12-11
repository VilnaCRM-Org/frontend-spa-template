import { render, screen } from '@testing-library/react';

import UICodeSnippet from '@/components/ui-code-snippet';
import loadIsolated from '@tests/unit/utils/isolated-module';

type CodeSnippetStylesModule = typeof import('@/components/ui-code-snippet/styles');

describe('UICodeSnippet', () => {
  it('renders the command as a code element', () => {
    render(<UICodeSnippet>make start</UICodeSnippet>);

    const code = screen.getByText('make start');
    expect(code.tagName).toBe('CODE');
    expect(code).toHaveStyle({ overflowWrap: 'anywhere' });
  });

  it('styles the snippet as wrapping monospace text on the paper background', async () => {
    const { default: styles } = await loadIsolated<CodeSnippetStylesModule>(
      () => import('@/components/ui-code-snippet/styles')
    );

    expect(styles).toEqual({
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      fontSize: '0.875em',
      padding: '0.125rem 0.375rem',
      borderRadius: '4px',
      backgroundColor: '#F4F5F6',
      color: '#1A1C1E',
      overflowWrap: 'anywhere',
    });
  });
});
