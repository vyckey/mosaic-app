import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { MosaicToastHost } from '@/components/mosaic';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSettingsStore } from '@/stores/use-settings-store';

import '@/global.css';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const themeMode = useSettingsStore((state) => state.appearance.themeMode);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* KeyboardProvider must sit above every screen: it is what feeds
          keyboard insets to react-native-keyboard-controller's views, and on
          Android its native side also hooks RN Modal windows (`topShow`), which
          is the only way a bottom sheet inside a Modal can be lifted.

          The two translucent props are required on Android: the provider
          decides whether the app draws behind the system bars from
          `isEdgeToEdge()`, evaluated once at module load, and here it resolves
          to false (no `react-native-edge-to-edge` module is installed and
          `DeviceInfo.isEdgeToEdge` is false in Expo Go). Without an explicit
          override the native side applies the status/navigation-bar insets as
          margins on the root content view, so the window background bleeds
          through as white bands above and below the app. */}
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <GluestackUIProvider mode={themeMode}>
          <ThemeProvider
            value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}
          >
            <AnimatedSplashOverlay />

            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="create"
                options={{
                  headerShown: false,
                  presentation: 'transparentModal',
                  animation: 'none',
                }}
              />

              <Stack.Screen name="dev" />
            </Stack>

            {/* Toast host is the Stack's last sibling on purpose: it floats
                above every screen (and above the transparent `create` modal),
                while its box-none wrapper lets touches fall straight through
                to the UI below whenever no toast is up. */}
            <MosaicToastHost />
          </ThemeProvider>
        </GluestackUIProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
