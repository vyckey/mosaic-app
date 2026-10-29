import { fireEvent, render, screen } from '@testing-library/react-native';
import { Inbox } from 'lucide-react-native';
import { Pressable, Text } from 'react-native';

import { MosaicEmpty } from '../MosaicEmpty';

describe('MosaicEmpty', () => {
  it('renders the title and description the caller passed', async () => {
    await render(
      <MosaicEmpty title="No moments yet" description="Add the first one" />,
    );

    expect(screen.getByText('No moments yet')).toBeTruthy();
    expect(screen.getByText('Add the first one')).toBeTruthy();
  });

  it('renders the icon disc only when an icon is given', async () => {
    const { toJSON } = await render(<MosaicEmpty icon={Inbox} title="Empty" />);

    // lucide glyphs render as react-native-svg host nodes (`RNSVGSvgView`).
    expect(JSON.stringify(toJSON())).toContain('"RNSVGSvgView"');
  });

  it('omits the icon disc without an icon', async () => {
    const { toJSON } = await render(<MosaicEmpty title="Empty" />);

    expect(JSON.stringify(toJSON())).not.toContain('"RNSVGSvgView"');
  });

  it('renders the action slot and passes presses through', async () => {
    const onPress = jest.fn();

    await render(
      <MosaicEmpty
        title="Empty"
        action={
          <Pressable onPress={onPress}>
            <Text>Add the first</Text>
          </Pressable>
        }
      />,
    );

    fireEvent.press(screen.getByText('Add the first'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('merges className onto the container', async () => {
    const { toJSON } = await render(
      <MosaicEmpty title="Empty" className="flex-1" />,
    );

    const root = toJSON();
    expect(String(root?.props.className)).toContain('flex-1');
  });
});
