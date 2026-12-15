import decorationStyleMapper from '@/components/error-page/utils/decoration-style-mapper';

const ROWS = { width: 161.5, height: 59, gapBelowCard: 20 };

describe('DecorationStyleMapper', () => {
  it('places a box at its coordinates', () => {
    expect(decorationStyleMapper.box({ x: 1, y: 2, width: 3, height: 4 })).toEqual({
      display: 'block',
      left: '1px',
      top: '2px',
      width: '3px',
      height: '4px',
    });
  });

  it('hides a box the breakpoint does not draw', () => {
    expect(decorationStyleMapper.box(null)).toEqual({ display: 'none' });
  });

  it('centres the dot rows on the bottom edge', () => {
    expect(decorationStyleMapper.rows(ROWS)).toEqual({
      display: 'block',
      left: '50%',
      bottom: 0,
      transform: 'translateX(-50%)',
      width: '161.5px',
      height: '59px',
    });
  });

  it('hides the dot rows the breakpoint does not draw', () => {
    expect(decorationStyleMapper.rows(null)).toEqual({ display: 'none' });
  });

  it('reserves the gap and the rows below the card, and nothing without rows', () => {
    expect(decorationStyleMapper.spaceBelowCard(ROWS)).toBe(79);
    expect(decorationStyleMapper.spaceBelowCard(null)).toBe(0);
  });
});
