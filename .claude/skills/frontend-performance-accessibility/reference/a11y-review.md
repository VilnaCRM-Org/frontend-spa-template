# Accessibility Review

## Checklist

- [ ] Buttons and links have accessible names.
- [ ] Inputs have labels and error associations.
- [ ] Modal dialogs have titles, trap focus while open and return it to the trigger on close;
      non-modal dialogs never trap focus.
- [ ] Icon-only controls expose labels.
- [ ] Color contrast is at least 4.5:1 for text and 3:1 for large text and UI boundaries.
- [ ] Keyboard interaction works for menus and forms, with a visible focus indicator.
- [ ] Pointer targets are at least 24 by 24 CSS px, or spaced so a 24 px circle centred on each
      overlaps no other target or its circle (2.5.8).
- [ ] Changes that matter are announced through one `UILiveStatus` region, not two competing
      mechanisms.
- [ ] `make test-a11y` passes; the full list is the definition of done in
      [acceptance-standard.md](../../../../docs/accessibility/acceptance-standard.md).

Use Playwright role and label locators to catch regressions.
