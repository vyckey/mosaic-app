import {
  BREAKPOINTS,
  columnsForWidth,
  isSplitLandscape,
  isSplitWidth,
  splitPaneWidth,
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

describe('isSplitLandscape', () => {
  it('splits only a window that is both wide enough and landscape', () => {
    expect(isSplitLandscape(1180, 820)).toBe(true); // iPad landscape
    expect(isSplitLandscape(1024, 768)).toBe(true); // iPad 9.7" landscape
    expect(isSplitLandscape(768, 768)).toBe(false); // square, not landscape
    expect(isSplitLandscape(820, 1180)).toBe(false); // iPad portrait
    expect(isSplitLandscape(768, 1024)).toBe(false); // exactly at width, portrait
    expect(isSplitLandscape(767, 390)).toBe(false); // below the width breakpoint
  });
});

describe('splitPaneWidth', () => {
  // The app's two presets: records = 40%/760 (content column),
  // me identity = 40%/400 (chrome clamp) — see features/*/panes.ts
  const records = { ratio: 0.4, max: 760 };
  const identity = { ratio: 0.4, max: 400 };

  it('gives the left pane 40% so the list keeps ≥60%', () => {
    expect(splitPaneWidth(768, records)).toBe(307); // iPad portrait
    expect(splitPaneWidth(1024, records)).toBe(409); // iPad landscape
    expect(splitPaneWidth(1194, records)).toBe(477); // iPad Pro 11" landscape
    expect(splitPaneWidth(1366, records)).toBe(546);
  });

  it('caps at the 760pt content column on very wide windows', () => {
    expect(splitPaneWidth(1900, records)).toBe(760); // 40% = 760 exactly
    expect(splitPaneWidth(2560, records)).toBe(760);
  });

  it('caps the identity column at 400pt — chrome, not content', () => {
    expect(splitPaneWidth(768, identity)).toBe(307); // iPad portrait
    expect(splitPaneWidth(900, identity)).toBe(360); // 40% = 360 exactly
    expect(splitPaneWidth(1024, identity)).toBe(400); // 40% = 409.6 → capped
    expect(splitPaneWidth(1900, identity)).toBe(400);
  });

  it('floors fractional widths so panes stay integral', () => {
    expect(Number.isInteger(splitPaneWidth(769, records))).toBe(true); // 307.6
    expect(Number.isInteger(splitPaneWidth(769, identity))).toBe(true);
  });

  it('honours any ratio/max pair, not just the app presets', () => {
    expect(splitPaneWidth(1000, { ratio: 0.5, max: 800 })).toBe(500);
    expect(splitPaneWidth(1000, { ratio: 0.5, max: 300 })).toBe(300);
    expect(splitPaneWidth(999, { ratio: 0.3, max: 500 })).toBe(299); // 299.7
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
