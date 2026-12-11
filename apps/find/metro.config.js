const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

module.exports = (() => {
  const config = getDefaultConfig(__dirname);
  const { transformer, resolver } = config;

  config.transformer = {
    ...transformer,
    babelTransformerPath: require.resolve('react-native-svg-transformer/expo'),
  };

  config.resolver = {
    ...resolver,
    assetExts: resolver.assetExts.filter((ext) => ext !== 'svg'),
    sourceExts: [...resolver.sourceExts, 'svg'],
    // react-native-maps registers native-only commands, which Metro refuses
    // to bundle for web ("Importing native-only module ... on web"). The web
    // build is only used for local preview, so swap in a placeholder.
    resolveRequest: (context, moduleName, platform) => {
      if (platform === 'web' && moduleName === 'react-native-maps') {
        return {
          filePath: path.resolve(__dirname, 'web-stubs/react-native-maps-stub.tsx'),
          type: 'sourceFile',
        };
      }
      // react-native-google-mobile-ads pulls in codegen native components that
      // Metro refuses to bundle for web. The app only initializes the SDK and
      // never shows ads on web, so a no-op stub is enough for local preview.
      if (platform === 'web' && moduleName === 'react-native-google-mobile-ads') {
        return {
          filePath: path.resolve(__dirname, 'web-stubs/react-native-google-mobile-ads-stub.ts'),
          type: 'sourceFile',
        };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  };

  return config;
})();
