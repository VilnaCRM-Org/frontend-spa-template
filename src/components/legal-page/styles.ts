import { customColors } from '@/styles/colors';

export default {
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '1rem',
    padding: '2rem 0',
  },
  heading: {
    margin: 0,
    color: customColors.text.dark,
    fontFamily: 'Golos, sans-serif',
    fontSize: '1.375rem',
    fontWeight: 700,
    lineHeight: 'normal',
    overflowWrap: 'anywhere',
    '&:focus': { outline: 'none' },
  },
  body: {
    margin: 0,
    color: customColors.text.dark,
    fontFamily: 'Golos, sans-serif',
    overflowWrap: 'anywhere',
  },
} as const;
