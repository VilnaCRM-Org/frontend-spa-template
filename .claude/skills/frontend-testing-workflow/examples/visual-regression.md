# Visual Regression Example

```typescript
import { test } from '@playwright/test';

import { PAGES, serverErrorScreens } from './constants';
import takeVisualSnapshot from './take-visual-snapshot';

test.describe.parallel('Server-error page', () => {
  for (const screen of serverErrorScreens) {
    test(`[server-error] ${screen.name}`, async ({ page }) => {
      await takeVisualSnapshot(page, PAGES.SERVER_ERROR, screen);
    });
  }
});
```

Only update snapshots after inspecting the rendered diff.
