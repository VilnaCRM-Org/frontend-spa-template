# Accessibility Review

## Checklist

- [ ] Buttons and links have accessible names.
- [ ] Inputs have labels and error associations.
- [ ] Dialogs trap focus and have titles.
- [ ] Icon-only controls expose labels.
- [ ] Color contrast is at least 4.5:1 for text and 3:1 for large text and UI boundaries.
- [ ] Keyboard interaction works for menus and forms, with a visible focus indicator.
- [ ] Pointer targets are at least 24 by 24 CSS px.
- [ ] Dynamic changes are announced through `UILiveStatus`.
- [ ] `make test-a11y` passes; the full list is the definition of done in
      [acceptance-standard.md](../../../../docs/accessibility/acceptance-standard.md).

Use Playwright role and label locators to catch regressions.
