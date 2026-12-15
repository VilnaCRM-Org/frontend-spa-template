import type { CSSObject } from '@emotion/react';

import ERROR_PAGE_GEOMETRY from '@/components/error-page/config/error-page-geometry';
import decorationStyleMapper from '@/components/error-page/utils/decoration-style-mapper';
import type { ErrorPageDotStyleSheet, ErrorPageGeometry } from '@/components/types/error-page';
import { customColors } from '@/styles/colors';

import responsiveStyles from './responsive-styles';

class ErrorPageDotStyles {
  public build(): ErrorPageDotStyleSheet {
    return {
      dot: {
        zIndex: 5,
        borderRadius: '50%',
        transform: 'translate(-50%, -50%)',
        backgroundColor: customColors.decorative.dot,
        ...this.perBreakpoint(({ dot }) => decorationStyleMapper.box(dot)),
      },
      dotColumns: {
        zIndex: 5,
        color: customColors.decorative.dotGrid,
        ...this.perBreakpoint(({ dotColumns }) => decorationStyleMapper.box(dotColumns)),
      },
      dotRows: {
        zIndex: 5,
        color: customColors.decorative.dotGrid,
        ...this.perBreakpoint(({ dotRows }) => decorationStyleMapper.rows(dotRows)),
      },
    };
  }

  private perBreakpoint(styleOf: (geometry: ErrorPageGeometry) => CSSObject): CSSObject {
    const { desktop, tablet, mobile } = ERROR_PAGE_GEOMETRY;
    return responsiveStyles.compose(styleOf(desktop), styleOf(tablet), styleOf(mobile));
  }
}

export default new ErrorPageDotStyles();
