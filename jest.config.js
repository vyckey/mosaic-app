const preset = require('jest-expo/jest-preset');

// jest-expo's transform map only covers .js/.jsx/.ts/.tsx, but packages that
// ship ESM resolve to .mjs via their `react-native` export condition (e.g.
// lucide-react-native → dist/esm/*.mjs). Extend the Babel pattern to the
// other ESM/CJS extensions so those files are compiled instead of being
// require()d as raw ESM.
const { '\\.[jt]sx?$': babelTransform, ...presetTransform } = preset.transform;

/** @type {import('jest').Config} */
module.exports = {
  ...preset,
  // Append (not replace) the preset's native setup so the React act flag and
  // the Reanimated stub are installed before any test module is evaluated.
  setupFiles: [...preset.setupFiles, '<rootDir>/jest.setup.js'],
  transform: {
    ...presetTransform,
    '\\.[cm]?[jt]sx?$': babelTransform,
  },
  transformIgnorePatterns: [
    // @shopify: flash-list ships ESM (`dist/index.js`) behind the react-native
    // export condition, like lucide-react-native below — must be compiled.
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|@gluestack-ui|nativewind|lucide-react-native|@shopify))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
};
