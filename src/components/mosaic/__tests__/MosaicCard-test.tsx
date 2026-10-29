import { fireEvent, render, screen } from '@testing-library/react-native';

import { MosaicCard } from '../MosaicCard';
import { MosaicText } from '../MosaicText';

describe('MosaicCard', () => {
  it('keeps the card non-interactive without onPress', async () => {
    await render(
      <MosaicCard testID="card">
        <MosaicText>Card body</MosaicText>
      </MosaicCard>,
    );

    expect(screen.getByTestId('card')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('makes the whole card pressable when onPress is provided', async () => {
    const onPress = jest.fn();

    await render(
      <MosaicCard
        onPress={onPress}
        accessibilityLabel="Open card"
        testID="card"
      >
        <MosaicText>Card body</MosaicText>
      </MosaicCard>,
    );

    const card = screen.getByRole('button', { name: 'Open card' });

    expect(screen.getByTestId('card')).toBe(card);
    fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
