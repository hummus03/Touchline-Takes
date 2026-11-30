// Extends app.json with push notifications (Firebase Cloud Messaging).
//
// GoogleService-Info.plist (Firebase's iOS config) is kept out of git. EAS builds get it
// from the GOOGLE_SERVICES_INFOPLIST file variable on expo.dev; a local copy in this
// folder also works. Without it (e.g. `npx expo start` for Expo Go) the app runs with
// push alerts switched off, but an EAS build stops with a clear error instead.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const localPlist = './GoogleService-Info.plist';
  const plist = process.env.GOOGLE_SERVICES_INFOPLIST
    || (fs.existsSync(path.join(__dirname, localPlist)) ? localPlist : undefined);

  if (!plist) {
    if (process.env.EAS_BUILD === 'true') {
      throw new Error(
        'GOOGLE_SERVICES_INFOPLIST is not set. Add GoogleService-Info.plist as a File variable ' +
        'named GOOGLE_SERVICES_INFOPLIST in the project\'s environment variables on expo.dev.');
    }
    return config;
  }

  return {
    ...config,
    ios: {
      ...config.ios,
      googleServicesFile: plist,
      entitlements: { ...(config.ios && config.ios.entitlements), 'aps-environment': 'production' },
      infoPlist: { ...(config.ios && config.ios.infoPlist), UIBackgroundModes: ['remote-notification'] },
    },
    plugins: [
      ...(config.plugins || []),
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      // Firebase's iOS SDK ships as Swift packages and needs dynamic frameworks.
      ['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }],
    ],
  };
};
