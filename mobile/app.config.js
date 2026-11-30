// Extends app.json with push notifications (Firebase Cloud Messaging).
//
// The push entitlement and the Firebase plugins are always declared, so `eas build` on a
// Mac (which reads this file locally to sync the App ID's capabilities and make the
// provisioning profile) always sees that the app uses push.
//
// GoogleService-Info.plist (Firebase's iOS config) is kept out of git. EAS builds get it
// from the GOOGLE_SERVICES_INFOPLIST file variable on expo.dev; a local copy in this
// folder also works. It is only needed when the native project is generated, so an EAS
// build without it stops with a clear error; `npx expo start` (Expo Go) doesn't need it.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const localPlist = './GoogleService-Info.plist';
  const plist = process.env.GOOGLE_SERVICES_INFOPLIST
    || (fs.existsSync(path.join(__dirname, localPlist)) ? localPlist : undefined);

  if (!plist && process.env.EAS_BUILD === 'true') {
    throw new Error(
      'GOOGLE_SERVICES_INFOPLIST is not set. Add GoogleService-Info.plist as a File variable ' +
      'named GOOGLE_SERVICES_INFOPLIST in the project\'s environment variables on expo.dev.');
  }

  return {
    ...config,
    ios: {
      ...config.ios,
      ...(plist ? { googleServicesFile: plist } : {}),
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
