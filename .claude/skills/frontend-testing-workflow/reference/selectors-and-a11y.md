# Selectors And Accessibility

## Locator Priority

1. Role and accessible name.
2. Label text.
3. Visible text.
4. A stable `id` only when no semantic query fits (source ships no `data-testid`).

## Accessibility Pressure

Tests should make inaccessible UI harder to ship. If a button cannot be selected
by role and name, check whether the component needs an accessible label.
