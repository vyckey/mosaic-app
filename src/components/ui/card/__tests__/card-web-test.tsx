/**
 * Regression test for the browser crash on the home page:
 * "Failed to set an indexed property [0] on 'CSSStyleDeclaration': Indexed
 * property setter is not supported".
 *
 * The native `Card` is an RN `View` (arrays fine), but `index.web.tsx`
 * renders a raw <div> — React DOM iterates an array's numeric indices and
 * writes them onto CSSStyleDeclaration, which throws. Jest resolves
 * `@/components/ui/card` to the native variant, so this test imports the web
 * file explicitly and asserts the host element only ever sees a flattened
 * style object.
 *
 * No jsdom here: RN's jest preset redefines `window` and crashes under the
 * jsdom environment, and the assertion only needs the rendered props.
 */
import { render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import { Card } from '../index.web';

// The web Card is typed against DOM props (no `testID`, and RN style shapes
// don't fit `CSSProperties`), so widen it once — this test asserts runtime
// behavior, driving it the same way MosaicCard does on web.
const WebCard = Card as unknown as ComponentType<Record<string, unknown>>;

describe('Card (web)', () => {
  it('flattens an RN-style array into a plain object for the host div', async () => {
    await render(
      <WebCard
        testID="card"
        className="bg-surface"
        style={[undefined, { borderRadius: 12 }, null]}
      />,
    );

    const style = screen.getByTestId('card').props.style;
    expect(Array.isArray(style)).toBe(false);
    expect(style).toEqual({ borderRadius: 12 });
  });

  it('passes a plain object style through unchanged', async () => {
    await render(<WebCard testID="card" style={{ borderRadius: 4 }} />);

    expect(screen.getByTestId('card').props.style).toEqual({ borderRadius: 4 });
  });

  it('renders with no style at all', async () => {
    await render(<WebCard testID="card" />);

    // Never an array — the empty case may resolve to undefined (RN flatten)
    // or {} (react-native-web flatten), both of which are valid for a div.
    const style = screen.getByTestId('card').props.style;
    expect(Array.isArray(style)).toBe(false);
    expect(style ?? {}).toEqual({});
  });
});
