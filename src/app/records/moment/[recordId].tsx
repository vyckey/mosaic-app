import { useLocalSearchParams } from 'expo-router';

import { MomentDetailScreen } from '@/features/records/moment/MomentDetailScreen';

/**
 * Moment detail route.
 *
 * Always the plain full-screen detail, in every window size: records detail
 * deliberately does NOT use the master-detail split (user decision, see
 * docs/responsive.md §3 — settings keeps the split via its subtree layout).
 * The phone behavior and the wide-window behavior are now identical, so the
 * URL, the route component and the back stack are the same everywhere.
 */
export default function MomentDetailRoute() {
  const { recordId } = useLocalSearchParams<{ recordId: string }>();

  return <MomentDetailScreen recordId={recordId} />;
}
