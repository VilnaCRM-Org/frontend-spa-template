import { paletteColors } from '@/styles/colors';

export default {
  standalone: {
    tone: 'brand',
    underline: 'none',
    responsiveSize: true,
    sx: {
      '&:visited:not(:hover):not(:active)': {
        color: paletteColors.primary.main,
      },
    },
  },
  inline: {
    tone: 'accessible',
    underline: 'always',
    responsiveSize: false,
    sx: {
      fontFamily: 'inherit',
      fontSize: 'inherit',
      fontWeight: 'inherit',
      lineHeight: 'inherit',
      textUnderlineOffset: '0.2em',
      '&:visited:not(:hover):not(:active)': {
        color: paletteColors.primary.linkText,
      },
    },
  },
} as const;
