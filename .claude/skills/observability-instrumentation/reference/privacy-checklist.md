# Privacy Checklist

- [ ] No tokens, passwords, cookies, or auth headers.
- [ ] No raw form values.
- [ ] No full API payloads.
- [ ] User identifiers are avoided or minimized.
- [ ] Error context is feature-level unless more detail is necessary.
- [ ] `piiScrubber` deep-scrubs denied keys and email, bearer and JWT patterns
      in nested values.
- [ ] Sentry runs with `sendDefaultPii: false`.
- [ ] Telemetry failure cannot block the user flow.
