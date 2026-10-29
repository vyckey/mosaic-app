import { Clock3, Home, MessageCircle, User } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { MosaicText } from '@/components/mosaic';
import { Icon } from '@/components/ui/icon';
import { useHaptic } from '@/hooks/use-haptic';

export type AppTabName = 'home' | 'records' | 'chat' | 'me';

interface AppTabProps {
  name: AppTabName;
  label: string;
  isFocused?: boolean;
  onPress?: () => void;
}

const icons = {
  home: Home,
  records: Clock3,
  chat: MessageCircle,
  me: User,
} as const;

export function AppTab({
  name,
  label,
  isFocused = false,
  onPress,
}: AppTabProps) {
  const IconComponent = icons[name];
  // Switching tabs is a pick, not a commit — a selection tick fits it.
  const haptic = useHaptic();

  return (
    <Pressable
      onPress={() => {
        haptic('selection');
        onPress?.();
      }}
      className="flex-1"
      accessibilityRole="tab"
      accessibilityState={{
        selected: isFocused,
      }}
    >
      {({ pressed }) => (
        <View
          className={[
            'flex-1 items-center justify-center',
            pressed ? 'opacity-70' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <Icon
            as={IconComponent}
            size="sm"
            className={isFocused ? 'text-primary' : 'text-text-muted'}
          />

          <MosaicText
            variant="tiny"
            tone={isFocused ? 'primary' : 'text-muted'}
            weight={isFocused ? '500' : undefined}
            className="mt-1"
          >
            {label}
          </MosaicText>
        </View>
      )}
    </Pressable>
  );
}
