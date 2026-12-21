# The iPhone app

The iPhone app is the 3D game bundled with [Capacitor](https://capacitorjs.com) 8. Everything it needs is inside the app (the game, three.js, the fonts and the airport data), so it works offline and downloads no code. The same `3d/src` builds both the website and the app.

| Path | What it is |
| --- | --- |
| `mobile/package.json` | Capacitor, its plugins (haptics, Firebase Analytics), three.js r128 and the fonts |
| `mobile/capacitor.config.json` | App id `com.harrisbasra.tu95bear`, name, colours |
| `mobile/version.json` | The version and build number written into the Xcode project |
| `mobile/scripts/build-www.mjs` | Builds `mobile/www` from `3d/index.html`, with three.js and the fonts bundled; fails if the page still loads remote files |
| `mobile/scripts/configure-ios.py` | Applies the native settings (below) to the Xcode project; safe to run again |
| `mobile/scripts/make-icons.py` | Draws the app icon and launch splash from the game's logo |
| `mobile/resources/` | `GoogleService-Info.plist` (Firebase iOS app), `PrivacyInfo.xcprivacy`, the icon and splash |
| `mobile/ios/` | The Xcode project (CocoaPods). `Pods/` and the copied web content are not committed |
| `mobile/store/` | App Store screenshots |

## In the game

`NATIVE` (in `b_core.js`) is true inside the app. Then:

- there is no 2D game to switch to, and no web sign-in (the app has no accounts, so App Store guideline 4.8 does not apply);
- touchdowns, gear and crashes tap the phone's haptic engine (`padPulse` in `g_pad.js`), unless controller rumble is off in Settings;
- the anonymous statistics go through the native Firebase Analytics SDK, built without the advertising identifier. The Settings switch turns them off;
- from 1.1 the app shows Google AdMob ads (`APPADS` in `3d/src/g_ads.js`): a rewarded ad in Career → Bank for sponsor credits and an interstitial after some finished flights, never during one. At launch Google's consent message (AdMob → Privacy & messaging, published 17 December 2026) and then Apple's tracking prompt; Settings shows Ad privacy choices where the consent message applies. AdMob app id `ca-app-pub-2611627532124748~6228325285`, units `/4045160866` (rewarded), `/2017763325` (interstitial), and from 1.2 `/8088626893` (banner) and `/2908452407` (app open); `app-ads.txt` is at harrisbasra.com;
- phones start on medium graphics.

Settings links to the [privacy policy](https://harrisbasra.com/tu95-bear/privacy.html) and [support page](https://harrisbasra.com/tu95-bear/support.html) (`pages/` in this repo, published with the site).

## Building

Needs a Mac with Xcode 16 or newer, Node 20+, CocoaPods and Python 3 with Pillow.

```bash
cd mobile
npm install
npm run sync          # builds www, copies it into the Xcode project, applies the native settings, pod install
npm run open          # opens the workspace in Xcode
```

Run it in the simulator from Xcode, or from the command line:

```bash
cd mobile/ios/App
xcodebuild -workspace App.xcworkspace -scheme App -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath ../DerivedData build
```

After changing the game, run `npm run sync` again. To bump the version, edit `mobile/version.json` (raise `build` for every upload) and sync.

If the iOS project ever needs regenerating: `rm -rf ios && npx cap add ios --packagemanager CocoaPods && npm run sync`.

## Native settings (`configure-ios.py`)

- Display name **Tu-95 Bear**, iPhone only, iOS 15 or newer, portrait and both landscape orientations, full screen, no status bar.
- `ITSAppUsesNonExemptEncryption` is `false`: the app uses only Apple's HTTPS, so no export compliance documents are needed.
- Firebase Analytics through the `AnalyticsWithoutAdIdSupport` subspec; ad personalisation signals and automatic screen reporting are off. From 1.1 the Google Mobile Ads SDK (via `@capacitor-community/admob`) does use the IDFA when the user allows tracking, so the App Privacy answers list Device ID and Advertising Data as used for tracking.
- `PrivacyInfo.xcprivacy`: no tracking; collects product interaction, a device id and coarse location, not linked to the user, for analytics only; uses `UserDefaults` for the app's own settings (reason `CA92.1`).

## Releasing

### Once

1. Enrol in the [Apple Developer Program](https://developer.apple.com/programs/enroll/) ($99 a year), as an individual or an organisation.
2. In Xcode, open the workspace, select the **App** target → **Signing & Capabilities**, tick **Automatically manage signing** and pick your team.
3. In [App Store Connect](https://appstoreconnect.apple.com), **Apps → +** → New App: platform iOS, name **Tu-95 Bear: Flight Simulator**, primary language English (UK or US), bundle id `com.harrisbasra.tu95bear`, SKU `tu95bear`.
4. **EU (Digital Services Act):** App Store Connect asks whether you are a trader. If the app earns money (ads, purchases), you are a trader, and Apple shows your address, phone and email on the EU store page. Choose before you submit; the app cannot be sold in the EU without an answer.

### Status

Version 1.0.0 (build 1) was submitted for review on 13 December 2026 from the REALEstate EYE SMC-PRIVATE LIMITED team (`CNSTUC78FJ`), App Store Connect app id `6846530517`, to be released automatically once approved. Free, in 174 countries and regions; not China mainland, which needs a government game licence (ISBN). Not on Mac or Apple Vision Pro.

On 15 December 2026 App Review asked for more information (Guideline 2.1): a screen recording on a physical iPhone, starting at launch, plus answers on the app's purpose, setup, external services, regional differences, protected material and In-App Purchase. The answers are now in the App Review notes; reply to the message with the same text and the recording. On 15 December the reply went in with an 80-second recording from an iPhone 18 Pro, and version 1.0.0 was resubmitted with build 3 (the phone layout for flights and the sideways hangar menu fix). It is set to release manually after approval.

Version 1.0.0 went live on 16 December 2026. Version 1.1.0 (ads, the phone flight layout) was prepared on 17 December with App Privacy answers updated for AdMob. Version 1.2.0 (6) adds the game-style phone menu, gates, the six new airports, more ad formats and the Remove ads in-app purchase (non-consumable `com.harrisbasra.tu95bear.noads`, $2.99; it needs the Paid Apps agreement, and must be submitted with the version). The StoreKit plugin is a local npm package, `mobile/plugins/store`, picked up by `cap sync`.

### Each release

1. `npm run sync` in `mobile/`, with `build` raised in `version.json`.
2. Archive and upload, from `mobile/`:
   ```bash
   cd ios/App && xcodebuild -workspace App.xcworkspace -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath ../build/TU95Bear.xcarchive -allowProvisioningUpdates DEVELOPMENT_TEAM=CNSTUC78FJ CODE_SIGN_STYLE=Automatic archive
   cd ../.. && xcodebuild -exportArchive -archivePath ios/build/TU95Bear.xcarchive -exportOptionsPlist ExportOptions.plist -exportPath ios/build/export -allowProvisioningUpdates
   ```
   (or in Xcode: **Product → Archive**, then **Distribute App → App Store Connect → Upload**).
3. In App Store Connect, add the build to **TestFlight** first and try it on a real iPhone (anyone with a public TestFlight link can install it, up to 10,000 testers).
4. When it is good, add the build to the version and **Submit for Review**.

## App Store listing

Copy these into App Store Connect.

- **Name** (30): Tu-95 Bear: Flight Simulator
- **Subtitle** (30): Airliners, jets & helicopters
- **Category:** Games → Simulation (secondary: Games → Casual)
- **Price:** Free. No in-app purchases.
- **Privacy policy URL:** https://harrisbasra.com/tu95-bear/privacy.html
- **Support URL:** https://harrisbasra.com/tu95-bear/support.html
- **Marketing URL:** https://harrisbasra.com/tu95-bear/3d/
- **Copyright:** © 2026 Harris Khalid
- **Keywords** (100): `flight,simulator,plane,airplane,pilot,airport,helicopter,jet,airliner,landing,autopilot,aviation,sim`

  Leave out other companies' names and trademarks (guideline 2.3.7).
- **Promotional text:** Fly 21 aircraft from heavy bombers and the biggest airliners to private jets and helicopters, at 8 real airports.
- **Description:**

  > Take off from Lahore and fly 21 aircraft: heavy bombers and transports, airliners from the 737 to the A380, long-range private jets and three helicopters, each with its own handling built from published figures.
  >
  > • 8 real airports, with runways from survey data: Lahore, Islamabad, Karachi, Dubai, London Heathrow, New York JFK, Istanbul and Jeddah.
  > • Fly between them on a world map with real distances, fuel burn and autopilot navigation. Speed up time, skip to the descent, or skip straight to final.
  > • Glass and classic cockpits, an autopilot that can land the plane for you, flaps, gear, spoilers and reverse thrust.
  > • Helicopters that fly like helicopters: collective, cyclic and pedals, hovering, ground effect and autorotation-like descents, with flight assist to help you learn.
  > • Missions with stars for smooth landings, and a career where you run your own airline.
  > • Detailed aircraft, golden-hour skies, night flying and crosswinds.
  > • Flight assist and landing assist for beginners; turn them off when you're ready.
  > • Works offline. No account needed. Free, with ads between flights, never while you fly.
  >
  > Aircraft names are used only to describe the aircraft. This game is not affiliated with or endorsed by any aircraft manufacturer or airline. Airports and cities are simplified.

- **Screenshots:** `mobile/store/screenshots/iphone-6.3/` (1206 × 2622 portrait, 2622 × 1206 landscape) go in **iPhone with Dynamic Island (medium display)**, which App Store Connect now uses for every iPhone size. The 1320 × 2868 originals are beside them.
- **Age rating:** answer **None** to every content question (there is no violence against people, no weapons use, no gambling, no user-generated content and no unrestricted web access; links open in Safari). That gives **4+**.
- **App privacy** (Data collection: **Yes**):

  | Data type | Linked to the user | Used for tracking | Purpose |
  | --- | --- | --- | --- |
  | Usage Data → Product Interaction | No | No | Analytics |
  | Identifiers → Device ID | No | No | Analytics |
  | Location → Coarse Location | No | No | Analytics |

- **Review notes:**

  > No account or sign-in is needed. Tap Take off to start a free flight from Lahore; flight assist and landing assist are on, so the aircraft is easy to fly. Flying works best in landscape. To try the autopilot landing, open Mission, pick 7 "Autoland, runway 36R", tap Take off and follow the on-screen steps. All content is bundled in the app and works offline. Anonymous usage statistics use Firebase Analytics without the advertising identifier and can be turned off in Settings. Aircraft names are used descriptively; there are no manufacturer or airline logos.

## Checklist against App Store Review Guidelines

| Guideline | How the app meets it |
| --- | --- |
| 2.1 App completeness | Full game, no placeholders, works offline; tested on the iPhone 17 simulator in portrait and landscape |
| 2.3 Accurate metadata | Screenshots are the app's own screens; no other companies' trademarks in the name or keywords |
| 2.5.2 No downloaded code | three.js, fonts and data are bundled; `build-www.mjs` refuses a page that loads remote scripts |
| 4.2 Minimum functionality | A complete offline game with native haptics, not a website in a frame |
| 4.8 Login services | No sign-in in the app |
| 5.1.1 Privacy | Privacy policy in the listing and in Settings; statistics can be switched off; no account, so no account deletion needed |
| 5.1.2 Data use | From 1.1: ATT prompt before any tracking, Google's consent message in the EEA, UK and Switzerland, App Privacy answers list tracking (Device ID, Advertising Data) |
| 5.2 Intellectual property | No airline liveries or manufacturer logos; descriptive names with a disclaimer |
| Export compliance | `ITSAppUsesNonExemptEncryption` = false |
