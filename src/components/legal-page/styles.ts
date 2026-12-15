import { customColors } from '@/styles/colors';
import pageHeading from '@/styles/page-heading';

export default {
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '1rem',
    padding: '2rem 0',
  },
  heading: pageHeading,
  body: {
    margin: 0,
    color: customColors.text.dark,
    fontFamily: 'Golos, sans-serif',
    overflowWrap: 'anywhere',
  },
} as const;
