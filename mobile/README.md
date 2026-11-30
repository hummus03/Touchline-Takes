# Touchline Takes for iPhone (and Android)

An Expo (React Native) app for touchlinetakes.com. It reads the site's static JSON feed
(`https://touchlinetakes.com/api/v1/`, built by `touchline_takes/web/api.py`), so it needs
no server of its own.

## What it does

- **Latest:** every published take, newest first. Pull down to refresh.
- **Clubs:** every club covered, grouped by league, with search. Tap the star to follow.
- **My clubs:** takes about the clubs you follow, with a badge on the tab for takes
  published since you last looked.
- **Article:** the full take with its citation markers, the "Touchline Take" verdict, and
  the sources (opened in an in-app browser). Follow a club from the article too.
- **Offline:** the last copy of each feed and article is kept on the phone.
- Light and dark mode, in the site's sand, maroon and gold.

Followed clubs are stored only on the phone. There are no accounts, and nothing is sent to
us.

## Run it on your iPhone (free, no Apple account needed)

You need a Mac with Node.js 22 or newer (`node -v`), and the **Expo Go** app from the App
Store on your iPhone, on the same Wi-Fi as the Mac.

```bash
cd mobile
```

```bash
npm install
```

```bash
npx expo start
```

Scan the QR code it prints with the iPhone's camera, and the app opens in Expo Go. Edits
reload on the phone as you save. With Xcode installed, press `i` instead to open the iOS
simulator.

To try it against a local build of the site rather than touchlinetakes.com:

```bash
EXPO_PUBLIC_API_BASE=http://<your-mac-ip>:8000/api/v1 npx expo start
```

## Checks

```bash
npx tsc --noEmit
```

```bash
npx expo-doctor
```

## Push alerts

Following a club subscribes the phone to that club's Firebase Cloud Messaging topic
(`club-<slug>`), so no device tokens are stored anywhere. After each deploy,
`scripts/post_social.py --network push` sends every new article once to the followers of
its clubs, and tapping the alert opens the article.

They work only in real builds (TestFlight or the App Store), not in Expo Go. Setup:

1. **Firebase project** (free) with an iOS app for bundle ID `com.touchlinetakes.app`.
2. **APNs key** from developer.apple.com (Keys, with Apple Push Notifications service),
   uploaded in Firebase under Project settings, Cloud Messaging.
3. **GoogleService-Info.plist** from Firebase, added on expo.dev as a **File** environment
   variable named `GOOGLE_SERVICES_INFOPLIST` (production). It stays out of git; a local
   copy in this folder also works for local builds.
4. **Service account key** (Firebase Project settings, Service accounts): its JSON goes in
   the GitHub secret `FIREBASE_SERVICE_ACCOUNT`, which the deploy workflow uses to send.

The first send run marks every existing article as already sent, so only new takes alert.

## App Store

Build and submit with EAS (`npx eas-cli@latest build -p ios --profile production
--auto-submit`). The App Store listing needs screenshots, a privacy policy URL
(https://touchlinetakes.com/privacy/) and a support URL.
