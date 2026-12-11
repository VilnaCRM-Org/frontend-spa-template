import { customColors, paletteColors } from '@/styles/colors';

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
  command: {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '0.875em',
    padding: '0.125rem 0.375rem',
    borderRadius: '4px',
    backgroundColor: paletteColors.background.paper,
    color: customColors.text.dark,
    overflowWrap: 'anywhere',
  },
} as const;
