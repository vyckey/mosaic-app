/**
 * Regression test for the line-height resolution bug in react-native-css
 * (fixed in 4.0.0-rc.2, present in <= 4.0.0-rc.1 / 3.1.0-rc.0).
 *
 * Tailwind v4 compiles `.text-tiny { line-height: var(--tw-leading, 18px) }`.
 * The old runtime treated the resolved fallback as a unitless multiplier and
 * multiplied it by the font size: 18 × 12 = 216 instead of 18 — line heights
 * 10–28x too large on any `text-*` class without a `leading-*` companion.
 *
 * 4.0.0-rc.2 keeps px lengths with their unit (`"18px"`) and the runtime uses
 * them as-is, while unitless values (e.g. `leading-none` → 1) still multiply
 * the font size. This test drives the real compiler + real resolver so a
 * dependency downgrade or behavior change fails here.
 */
import { compile } from 'react-native-css/compiler';

// Not exported via package.json "exports"; require it by path (jest bypasses
// the exports map for relative specifiers).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { resolveValue } = require('../../node_modules/react-native-css/dist/commonjs/native/styles/resolve.js') as {
  resolveValue: (
    value: unknown,
    get: (name: string) => unknown,
    options: Record<string, unknown>,
  ) => unknown;
};

/**
 * Compile a tiny CSS snippet and return the `lineHeight` function descriptor
 * of a class. In the compiled `d` array it sits inside a `[value, property,
 * flags]` entry: `[[{}, 'lineHeight', value, 1], 'lineHeight', 1]` — the
 * inner `[{}, 'lineHeight', …]` token (recognised by its empty-object marker)
 * is what the runtime resolves to a number.
 */
function compileLineHeight(className: string, css: string): unknown {
  const sheet = compile(css, { filename: `${className}.css` }).stylesheet() as {
    s: Record<string, [string, Array<{ d?: unknown[] }> | unknown[]]>;
  };
  for (const key of Object.keys(sheet.s)) {
    const [name, rules] = sheet.s[key];
    if (name !== className || !Array.isArray(rules)) continue;
    for (const rule of rules) {
      const descriptors = (rule as { d?: unknown[] }).d;
      if (!Array.isArray(descriptors)) continue;
      for (const entry of descriptors) {
        // Style-function token: [{}, 'lineHeight', …], wrapped as [token, prop, flags].
        if (
          Array.isArray(entry) &&
          Array.isArray(entry[0]) &&
          entry[0][1] === 'lineHeight'
        ) {
          return entry[0];
        }
      }
    }
  }
  throw new Error(`no lineHeight descriptor compiled for .${className}`);
}

/** Resolves `--__rn-css-em` (font size); everything else falls through. */
const withFontSize =
  (fontSize: number) =>
  (name: string): unknown =>
    name === '__rn-css-em' ? fontSize : undefined;

describe('react-native-css line-height resolution', () => {
  it('uses a px fallback as the line height itself, not as a multiplier', () => {
    const descriptor = compileLineHeight(
      'text-tiny',
      '.text-tiny { font-size: 12px; line-height: var(--tw-leading, 18px); }',
    );

    // No leading-* class on the element: --tw-leading is unset, so the px
    // fallback applies. The buggy runtime returned 18 × 12 = 216 here.
    expect(resolveValue(descriptor, withFontSize(12), {})).toBe(18);
  });

  it('still multiplies a unitless leading value by the font size', () => {
    const descriptor = compileLineHeight(
      'text-display',
      '.text-display { font-size: 28px; line-height: var(--tw-leading, 36px); }',
    );
    const options = {
      // Element-level declarations the runtime hands to varResolver:
      // leading-none's `--tw-leading: 1` (unitless) and the text-display
      // rule's font size, which the lineHeight resolver multiplies by.
      inlineVariables: { 'tw-leading': 1, '__rn-css-em': 28 },
    };

    // 1 × 28 = 28 — the intended CSS semantics of a unitless `leading-none`
    // (`--tw-leading: 1`), which is how any `leading-*` utility must resolve.
    expect(resolveValue(descriptor, withFontSize(28), options)).toBe(28);

    // Without the variable the px fallback applies: 36, not 36 × 28 = 1008.
    expect(resolveValue(descriptor, withFontSize(28), {})).toBe(36);
  });
});
