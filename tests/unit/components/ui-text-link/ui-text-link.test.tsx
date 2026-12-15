import { fireEvent, render, screen } from '@testing-library/react';

import UITextLink from '@/components/ui-text-link';

const label: string = 'Privacy Policy';

const styleRulesOf = (element: HTMLElement): CSSStyleRule[] => {
  const classes = Array.from(element.classList, (name) => `.${name}`);

  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
    .filter((rule) => classes.some((name) => rule.selectorText.startsWith(name)));
};

const ruleFor = (element: HTMLElement, suffix: string): CSSStyleDeclaration | undefined =>
  styleRulesOf(element).find((rule) =>
    Array.from(element.classList).some((name) => rule.selectorText === `.${name}${suffix}`)
  )?.style;

describe('UITextLink', () => {
  it('renders a link named by its text to the given href', () => {
    render(<UITextLink href="/privacy-policy">{label}</UITextLink>);

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', '/privacy-policy');
  });

  it('draws the Figma brand text link with no underline', () => {
    render(
      <UITextLink href="/privacy-policy" variant="standalone">
        {label}
      </UITextLink>
    );

    const style = getComputedStyle(screen.getByRole('link', { name: label }));

    expect(style.color).toBe('rgb(30, 174, 255)');
    expect(style.fontWeight).toBe('500');
    expect(style.fontSize).toBe('0.9375rem');
    expect(style.lineHeight).toBe('1.125rem');
    expect(style.textDecoration).toBe('none');
  });

  it('draws the keyboard focus outline in the high-contrast dark ink', () => {
    render(<UITextLink href="/privacy-policy">{label}</UITextLink>);

    const link = screen.getByRole('link', { name: label });
    const focusStyle = ruleFor(link, ':focus');
    const pointerFocusStyle = ruleFor(link, ':focus:not(:focus-visible)');

    expect(focusStyle?.getPropertyValue('outline')).toBe('2px solid #404142');
    expect(focusStyle?.getPropertyValue('outline-offset')).toBe('2px');
    expect(pointerFocusStyle?.getPropertyValue('outline')).toBe('none');
  });

  it('keeps the brand colour once the link is visited', () => {
    render(
      <UITextLink href="/privacy-policy" variant="standalone">
        {label}
      </UITextLink>
    );

    const visitedStyle = ruleFor(
      screen.getByRole('link', { name: label }),
      ':visited:not(:hover):not(:active)'
    );

    expect(visitedStyle?.getPropertyValue('color')).toBe('#1EAEFF');
  });

  describe('inline variant', () => {
    const inlineLabel: string = 'Contributing guide';

    it('draws the accessible link colour, underlined, in the surrounding type', () => {
      render(
        <UITextLink href="/docs" variant="inline">
          {inlineLabel}
        </UITextLink>
      );

      const link = screen.getByRole('link', { name: inlineLabel });
      const style = getComputedStyle(link);
      const baseRule = ruleFor(link, '');

      expect(style.color).toBe('rgb(0, 116, 181)');
      expect(style.textDecoration).toBe('underline');
      expect(baseRule?.getPropertyValue('font-family')).toBe('inherit');
      expect(baseRule?.getPropertyValue('font-size')).toBe('inherit');
      expect(baseRule?.getPropertyValue('font-weight')).toBe('inherit');
      expect(baseRule?.getPropertyValue('line-height')).toBe('inherit');
    });

    it('keeps the accessible colour once the link is visited', () => {
      render(
        <UITextLink href="/docs" variant="inline">
          {inlineLabel}
        </UITextLink>
      );

      const visitedStyle = ruleFor(
        screen.getByRole('link', { name: inlineLabel }),
        ':visited:not(:hover):not(:active)'
      );

      expect(visitedStyle?.getPropertyValue('color')).toBe('#0074B5');
    });

    it('hands a click to the given handler', () => {
      const onClick = jest.fn((event: { preventDefault: () => void }) => {
        event.preventDefault();
      });

      render(
        <UITextLink href="/docs" variant="inline" onClick={onClick}>
          {inlineLabel}
        </UITextLink>
      );
      fireEvent.click(screen.getByRole('link', { name: inlineLabel }));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
