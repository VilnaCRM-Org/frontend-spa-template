# Visual Regression Example

This spec belongs in `tests/visual/`: its relative imports resolve to `tests/visual/constants.ts`
and `tests/visual/take-visual-snapshot.ts`, so it does not run from this `examples/` folder.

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
