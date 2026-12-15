import type { CSSObject } from '@emotion/react';

import type { ErrorPageBoxGeometry, ErrorPageGeometry } from '@/components/types/error-page';

class DecorationStyleMapper {
  public box(box: ErrorPageBoxGeometry | null): CSSObject {
    return box === null
      ? { display: 'none' }
      : {
          display: 'block',
          left: `${box.x}px`,
          top: `${box.y}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
        };
  }

  public rows(rows: ErrorPageGeometry['dotRows']): CSSObject {
    return rows === null
      ? { display: 'none' }
      : {
          display: 'block',
          left: '50%',
          bottom: 0,
          transform: 'translateX(-50%)',
          width: `${rows.width}px`,
          height: `${rows.height}px`,
        };
  }

  public spaceBelowCard(rows: ErrorPageGeometry['dotRows']): number {
    return rows === null ? 0 : rows.gapBelowCard + rows.height;
  }
}

export default new DecorationStyleMapper();
