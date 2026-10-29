import { useLocalSearchParams } from 'expo-router';

import { TraitDetailScreen } from '@/features/me/portrait/TraitDetailScreen';

export default function TraitDetailRoute() {
  const { traitId } = useLocalSearchParams<{ traitId: string }>();

  return <TraitDetailScreen traitId={traitId} />;
}
