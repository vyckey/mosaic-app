import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { motion } from '@/theme/motion';

import {
  CreateSheet,
  type CreateActionType,
  type CreateFormat,
} from './CreateSheet';

/**
 * Wait for the sheet's exit animations (scrim fade + panel slide, both
 * `motion.duration.base`) before unmounting the route. Two extra frames are
 * added because the animations only start on the render that follows
 * `setVisible(false)` — firing exactly at `motion.duration.base` would cut the
 * last few pixels of the slide and make the sheet snap away.
 */
const EXIT_DELAY = motion.duration.base + 32;

export function CreateScreen() {
  // The sheet owns its exit animation, so the route has to stay mounted until
  // it has played out. The route is registered with `animation: 'none'`, which
  // means there is no transition to hide behind: navigating on the same frame
  // as the tap unmounts the Modal instantly and the sheet simply disappears.
  const [visible, setVisible] = useState(true);
  const closingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cancel a pending navigation if the route goes away on its own (system
  // back during the close animation), otherwise `router.back()` would pop an
  // unrelated screen.
  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  /** Play the exit animation, then run `navigate` (defaults to going back). */
  const dismiss = (navigate?: () => void) => {
    if (closingRef.current) {
      return;
    }
    closingRef.current = true;
    setVisible(false);
    timerRef.current = setTimeout(() => {
      if (navigate) {
        navigate();
      } else {
        router.back();
      }
    }, EXIT_DELAY);
  };

  const handleAction = (
    action: CreateActionType,
    draft?: string,
    format?: CreateFormat,
    tags?: string[],
  ) => {
    if (action === 'moment') {
      dismiss(() => router.replace('/moment'));
      return;
    }
    if (action === 'text') {
      dismiss(() =>
        router.push({
          pathname:
            format === 'RICH_TEXT'
              ? '/records/writing/rich-text'
              : '/records/writing',
          params: {
            ...(draft ? { draft } : {}),
            ...(format ? { format } : {}),
            ...(tags ? { tags: tags.join(',') } : {}),
          },
        }),
      );
      return;
    }
    // Remaining modes (mood, check-in) keep the sheet open so the draft can be
    // edited and saved again.
    console.log('create action:', action, draft, format, tags);
  };

  return (
    <CreateSheet
      visible={visible}
      onAction={handleAction}
      onClose={() => dismiss()}
    />
  );
}
