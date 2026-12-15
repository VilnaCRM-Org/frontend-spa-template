import { render } from '@testing-library/react';

import UITextLink from '@/components/ui-text-link';

const mockToolkitLink = jest.fn((_props: unknown) => null);

jest.mock('@vilnacrm/ui-toolkit/ui-link', () => ({
  __esModule: true,
  default: (props: unknown): null => mockToolkitLink(props),
}));

describe('UITextLink seam', () => {
  beforeEach(() => {
    mockToolkitLink.mockClear();
  });

  it('renders the ui-toolkit link as a brand text link in the standalone variant', () => {
    render(
      <UITextLink href="/privacy-policy" variant="standalone">
        Privacy Policy
      </UITextLink>
    );

    expect(mockToolkitLink).toHaveBeenCalledWith({
      href: '/privacy-policy',
      appearance: 'text',
      tone: 'brand',
      underline: 'none',
      responsiveSize: true,
      onClick: undefined,
      sx: { '&:visited:not(:hover):not(:active)': { color: '#1EAEFF' } },
      children: 'Privacy Policy',
    });
  });

  it('renders the inline variant in the accessible tone, underlined, in the body type', () => {
    const onClick = jest.fn();

    render(
      <UITextLink href="/docs" variant="inline" onClick={onClick}>
        Documentation
      </UITextLink>
    );

    expect(mockToolkitLink).toHaveBeenCalledWith({
      href: '/docs',
      appearance: 'text',
      tone: 'accessible',
      underline: 'always',
      responsiveSize: false,
      onClick,
      sx: {
        fontFamily: 'inherit',
        fontSize: 'inherit',
        fontWeight: 'inherit',
        lineHeight: 'inherit',
        textUnderlineOffset: '0.2em',
        '&:visited:not(:hover):not(:active)': { color: '#0074B5' },
      },
      children: 'Documentation',
    });
  });
});
