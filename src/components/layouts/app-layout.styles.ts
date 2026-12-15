export default {
  frame: {
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
  },
  main: {
    flexGrow: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    '&:focus:not(:focus-visible)': { outline: 'none' },
  },
  footerSlot: { minHeight: '4.125rem' },
} as const;
