# Frontend Features

## New Or Changed Feature

Update the feature README or closest owning doc when a feature adds:

- New route or navigation behavior.
- New translations or validation copy.
- New API or repository interaction.
- New test setup requirements.

## Translations

Add every new or renamed key to both feature catalogs (`i18n/en.json` and
`i18n/uk.json`), then regenerate the committed aggregate and commit it with the
catalog change:

```bash
make i18n-generate
make lint-i18n
```

`make lint-i18n` (part of `make lint`) fails when `src/i18n/localization.json`
is stale or the two locales lose key parity.

## Verification To Document

Mention the smallest useful commands:

```bash
make test-unit-client
make test-e2e
make test-visual
make lint
```
