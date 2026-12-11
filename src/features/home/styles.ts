import { customColors } from '@/styles/colors';

export default {
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '1rem',
    paddingTop: '2rem',
    paddingBottom: '2rem',
  },
  heading: {
    margin: 0,
    fontFamily: 'Golos, sans-serif',
    fontWeight: 700,
    fontSize: '1.375rem',
    lineHeight: 'normal',
    color: customColors.text.dark,
  },
  description: {
    margin: 0,
    fontFamily: 'Golos, sans-serif',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  sectionHeading: {
    margin: 0,
    fontFamily: 'Golos, sans-serif',
    fontWeight: 600,
    fontSize: '1.125rem',
    lineHeight: 'normal',
    color: customColors.text.dark,
  },
  list: {
    margin: 0,
    paddingLeft: '1.5rem',
    fontFamily: 'Golos, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
} as const;
