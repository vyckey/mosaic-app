import { WelcomeScreen } from '@/features/welcome/WelcomeScreen';

/**
 * The app entry route (`/`). The welcome page lives at the root — outside the
 * tabs group — so the floating tab capsule never overlays it; its arrow
 * replaces this route with the home tab.
 */
export default function IndexRoute() {
  return <WelcomeScreen />;
}
