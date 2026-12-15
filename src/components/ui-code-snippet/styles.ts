import { customColors, paletteColors } from '@/styles/colors';

export default {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: '0.875em',
  padding: '0.125rem 0.375rem',
  borderRadius: '4px',
  backgroundColor: paletteColors.background.paper,
  color: customColors.text.dark,
  overflowWrap: 'anywhere',
} as const;
