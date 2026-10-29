import {
  BREAKPOINTS,
  columnsForWidth,
  isSplitWidth,
  resolveIdentityPaneWidth,
  resolveSplitPaneWidth,
  windowClassForWidth,
  windowValueForWidth,
} from '../breakpoints';

describe('windowClassForWidth', () => {
  it('classifies widths below 600 as compact', () => {
    expect(windowClassForWidth(0)).toBe('compact');
    expect(windowClassForWidth(390)).toBe('compact'); // iPhone portrait
    expect(windowClassForWidth(599)).toBe('compact');
  });

  it('classifies 600–839 as medium', () => {
    expect(windowClassForWidth(600)).toBe('medium'); // boundary: inclusive
    expect(windowClassForWidth(667)).toBe('medium'); // iPhone SE landscape
    expect(windowClassForWidth(839)).toBe('medium');
  });

  it('classifies 840 and up as expanded', () => {
    expect(windowClassForWidth(840)).toBe('expanded'); // boundary: inclusive
    expect(windowClassForWidth(1194)).toBe('expanded'); // iPad Pro 11" landscape
    expect(windowClassForWidth(2048)).toBe('expanded');
  });
});

describe('isSplitWidth', () => {
  it('turns on exactly at the split breakpoint', () => {
    expect(isSplitWidth(BREAKPOINTS.split - 1)).toBe(false); // 767
    expect(isSplitWidth(BREAKPOINTS.split)).toBe(true); // 768
    expect(isSplitWidth(1024)).toBe(true);
  });
});

describe('resolveSplitPaneWidth', () => {
  it('gives the left pane 40% so the list keeps ≥60%', () => {
    expect(resolveSplitPaneWidth(768)).toBe(307); // iPad portrait
    expect(resolveSplitPaneWidth(1024)).toBe(409); // iPad landscape
    expect(resolveSplitPaneWidth(1194)).toBe(477); // iPad Pro 11" landscape
    expect(resolveSplitPaneWidth(1366)).toBe(546);
  });

  it('caps at the 760pt content column on very wide windows', () => {
    expect(resolveSplitPaneWidth(1900)).toBe(760); // 40% = 760 exactly
    expect(resolveSplitPaneWidth(2560)).toBe(760);
  });

  it('floors fractional widths so panes stay integral', () => {
    expect(Number.isInteger(resolveSplitPaneWidth(769))).toBe(true); // 307.6
  });
});

describe('resolveIdentityPaneWidth', () => {
  it('gives the identity column 40% so the module grid keeps ≥60%', () => {
    expect(resolveIdentityPaneWidth(768)).toBe(307); // iPad portrait
    expect(resolveIdentityPaneWidth(900)).toBe(360); // 40% = 360 exactly
  });

  it('caps at 400pt — the identity column is chrome, not content', () => {
    expect(resolveIdentityPaneWidth(1024)).toBe(400); // 40% = 409.6 → capped
    expect(resolveIdentityPaneWidth(1900)).toBe(400);
  });

  it('floors fractional widths so panes stay integral', () => {
    expect(Number.isInteger(resolveIdentityPaneWidth(769))).toBe(true); // 307.6
  });
});

describe('columnsForWidth', () => {
  const spec = { compact: 1, medium: 2, expanded: 3 };

  it('picks the column count of each window class', () => {
    expect(columnsForWidth(390, spec)).toBe(1);
    expect(columnsForWidth(700, spec)).toBe(2);
    expect(columnsForWidth(1200, spec)).toBe(3);
  });

  it('falls back to the next smaller provided level', () => {
    expect(columnsForWidth(1200, { compact: 2 })).toBe(2);
    expect(columnsForWidth(1200, { compact: 1, medium: 4 })).toBe(4);
    expect(columnsForWidth(700, { compact: 3 })).toBe(3);
  });
});

describe('windowValueForWidth', () => {
  it('resolves the value of each window class', () => {
    const values = { compact: 'phone', medium: 'landscape', expanded: 'desk' };
    expect(windowValueForWidth(390, values)).toBe('phone');
    expect(windowValueForWidth(700, values)).toBe('landscape');
    expect(windowValueForWidth(1200, values)).toBe('desk');
  });

  it('works for any value type, not just numbers', () => {
    const layout = { compact: { cols: 1 }, expanded: { cols: 3 } };
    expect(windowValueForWidth(390, layout)).toEqual({ cols: 1 });
    expect(windowValueForWidth(700, layout)).toEqual({ cols: 1 }); // medium omitted → compact
    expect(windowValueForWidth(1200, layout)).toEqual({ cols: 3 });
  });

  it('falls back expanded → medium → compact', () => {
    expect(windowValueForWidth(1200, { compact: 'c', medium: 'm' })).toBe('m');
    expect(windowValueForWidth(1200, { compact: 'c' })).toBe('c');
    expect(windowValueForWidth(700, { compact: 'c' })).toBe('c');
  });
});
