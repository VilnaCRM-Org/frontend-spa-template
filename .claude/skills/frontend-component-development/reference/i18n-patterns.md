# I18n Patterns

## Translation Files

Feature translations live near the feature:

```text
src/modules/<module>/features/<feature>/i18n/en.json
src/modules/<module>/features/<feature>/i18n/uk.json
```

App-shell features outside a module follow the same shape:

```text
src/features/<feature>/i18n/en.json
src/features/<feature>/i18n/uk.json
```

Shared components outside a module own their catalog beside the component:

```text
src/components/<component>/i18n/en.json
src/components/<component>/i18n/uk.json
```

## Rules

- Add English and Ukrainian keys together, then run `make i18n-generate` and
  commit the regenerated `src/i18n/localization.json`.
- Do not hardcode user-facing strings in JSX.
- Keep keys grouped by feature and screen.
- Preserve existing key naming style in nearby files.
