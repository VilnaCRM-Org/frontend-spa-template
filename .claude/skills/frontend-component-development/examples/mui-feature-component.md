# MUI Feature Component

Props live in a type-only file (issue #88); the component imports them with `import type`.

```typescript
// src/modules/<module>/features/<feature>/types/components/save-panel.ts
export interface SavePanelProps {
  isSaving: boolean;
  onSave: () => void;
}
```

The component composes the kit's `UIButton`, `UITypography` and `UILiveStatus` instead of raw MUI.
`UIButton` extends MUI `ButtonProps`, so MUI v9's native `loading` is available: the button goes
natively disabled while the localized label stays in the DOM, and one polite `UILiveStatus`
announces the busy state (CLAUDE.md, Important Patterns 5).

```typescript
// src/modules/<module>/features/<feature>/components/save-panel/index.tsx
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import UIButton from '@/components/ui-button';
import UILiveStatus from '@/components/ui-live-status';
import UITypography from '@/components/ui-typography';
import type {
  SavePanelProps,
} from '@/modules/<module>/features/<feature>/types/components/save-panel';

export default function SavePanel({ isSaving, onSave }: SavePanelProps): JSX.Element {
  const { t } = useTranslation();

  return (
    <section aria-busy={isSaving}>
      <UITypography component="h2" variant="h6">
        {t('<feature>.save.title')}
      </UITypography>
      <UIButton
        variant="contained"
        loading={isSaving}
        loadingPosition="center"
        onClick={onSave}
      >
        {t('<feature>.save.button')}
      </UIButton>
      <UILiveStatus message={isSaving ? t('<feature>.save.saving') : ''} />
    </section>
  );
}
```

Keep feature copy in `i18n/en.json` and `i18n/uk.json`, then run `make i18n-generate`.
