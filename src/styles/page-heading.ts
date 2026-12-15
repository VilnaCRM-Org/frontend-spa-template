import { customColors } from '@/styles/colors';

const pageHeading = {
  margin: 0,
  color: customColors.text.dark,
  fontFamily: 'Golos, sans-serif',
  fontSize: '1.375rem',
  fontWeight: 700,
  lineHeight: 'normal',
  overflowWrap: 'anywhere',
  '&:focus': { outline: 'none' },
} as const;

export default pageHeading;
