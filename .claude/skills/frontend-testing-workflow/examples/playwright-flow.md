# Playwright Flow Example

```typescript
import { test, expect } from '@playwright/test';

test('an unknown route renders the not-found page', async ({ page }) => {
  await page.goto('/no-such-page');

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
});
```

Use accessible locators first. Source ships no `data-testid`; fall back to a
stable `id` only when the UI has no accessible name.
