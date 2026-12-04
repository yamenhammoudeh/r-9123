# Lekebytte mobile apps: TestFlight (iPhone) and Google Play (Android)

The phone apps are Capacitor wrappers around the same React app. They ship the
built `dist/` bundle inside the app (no remote URL) and talk to the self-hosted
backend `https://api.lekebytte.no`.

- App ID / bundle ID / package name: `no.lekebytte.app`
- App name on the home screen: **Lekebytte**
- iOS project: `ios/` (Swift Package Manager, no CocoaPods)
- Cloud build: GitHub Actions, workflow `.github/workflows/ios-testflight.yml`

> `README-CAPACITOR.md` is the older Lovable guide (ToySwap name, Firebase). This file replaces it for store builds.

---

## iPhone: one-time setup (done by the account owner, in the browser)

Never paste keys or passwords into a chat. They go only into Apple's and GitHub's own pages.

### 1. Register the bundle ID
1. Open <https://developer.apple.com/account/resources/identifiers/list> and sign in.
2. Click **+** → **App IDs** → **Continue** → **App** → **Continue**.
3. Description: `Lekebytte`. Bundle ID: choose **Explicit** and type `no.lekebytte.app`.
4. Leave capabilities as they are → **Continue** → **Register**.

### 2. Create the app in App Store Connect
1. Open <https://appstoreconnect.apple.com/apps> → **+** → **New App**.
2. Platform **iOS**, Name **Lekebytte** (if taken, e.g. `Lekebytte – bytt leker`),
   Primary language **Norwegian Bokmål**, Bundle ID **no.lekebytte.app**, SKU `lekebytte-ios`,
   User access **Full Access** → **Create**.

### 3. Create an App Store Connect API key (lets the cloud build sign and upload)
1. Open <https://appstoreconnect.apple.com/access/integrations/api> (Users and Access → Integrations → App Store Connect API).
   If asked, click **Request Access** first and accept.
2. Under **Team Keys** click **+** (Generate API Key). Name: `GitHub CI`. Access: **Admin**
   (Admin is required so Apple can create the distribution certificate for the cloud build).
3. Click **Download** next to the new key. You get a file `AuthKey_XXXXXXXXXX.p8`. It can be downloaded only once: keep it safe.
4. Note two values shown on that page: the **Key ID** (in the key's row) and the **Issuer ID** (above the table).

### 4. Find your Team ID
<https://developer.apple.com/account> → **Membership details** → **Team ID** (10 characters).

### 5. Add five secrets to GitHub
Open <https://github.com/yamenhammoudeh/r-9123/settings/secrets/actions> → **New repository secret**, once for each:

| Name | Value |
|---|---|
| `APPLE_TEAM_ID` | Team ID from step 4 |
| `ASC_KEY_ID` | Key ID from step 3 |
| `ASC_ISSUER_ID` | Issuer ID from step 3 |
| `ASC_KEY_P8` | Open the `.p8` file in Notepad, select all, copy, paste (include the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The same anon/publishable key the web server uses for `VITE_SUPABASE_PUBLISHABLE_KEY` in its `.env.production.local` (Supabase `ANON_KEY`) |

The backend URL (`https://api.lekebytte.no`) is not secret and is already in the workflow.

## iPhone: making a build

- In GitHub: **Actions** → **iOS TestFlight** → **Run workflow** → **Run workflow**, or
- push a tag: `git tag ios-v1.0.0-1 && git push origin ios-v1.0.0-1`.

The build takes about 10–20 minutes. Afterwards Apple processes it for 5–30 minutes; it then
shows up in App Store Connect → your app → **TestFlight**. Each run gets a new build number
automatically (`<run number>.<attempt>`); the version shown to users is `1.0` (`MARKETING_VERSION` in Xcode project).

## iPhone: installing via TestFlight
1. App Store Connect → Lekebytte → **TestFlight** → **Internal Testing** → **+** → create group `Team`, add yourself (and others on the team, max 100).
2. Select the build in the group. Because the app declares it uses no non-exempt encryption, no export-compliance question should block it.
3. On the iPhone install **TestFlight** from the App Store, open the invite email (or the TestFlight app) and tap **Install**.

External testers (people outside your App Store Connect team) need a short Apple "Beta App Review" first.

## Known limitations of this first build (current app, before the redesign)
- **Google / Apple sign-in buttons** use Lovable's OAuth broker, which redirects back to the web origin. Inside the app that origin is `capacitor://localhost`, so those buttons will most likely not work. Email/password and SMS login should work. Fix later with native sign-in (e.g. `@capacitor/browser` + a deep link `no.lekebytte.app://auth/callback`, or a native Apple/Google sign-in plugin).
- **Links in emails** (password reset, magic link, confirm email) point at the web app, not the phone app. They still work in the browser.
- **Share/QR links** built from `window.location.origin` will point to `capacitor://localhost` inside the app; should use `https://app.lekebytte.no` instead.
- **Push notifications** are not set up: they need an APNs key, the Push Notifications capability and a sender (FCM or APNs) on the backend. The app does not crash without them; it just won't receive pushes.
- **App icon** is a temporary crop of the old ToySwap icon (no text). The redesign will provide the real icon; replace `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` (1024×1024, no transparency) and the three `Splash.imageset` images.
- `@capacitor-firebase/messaging` was removed: it was unused and would crash the iOS app at launch without a Firebase config file.

Before a public App Store release (not needed for TestFlight internal testing): App Privacy answers, a privacy policy URL, screenshots, an account-deletion option inside the app (Apple guideline 5.1.1(v)), and Sign in with Apple must keep working if Google sign-in is offered (4.8).

---

## Android (next): Google Play internal testing

Same approach: the bundle in the app, built in the cloud, uploaded by a workflow.

### What the account owner does
1. Create a Google Play developer account at <https://play.google.com/console/signup> (one-time USD 25, identity verification takes a few days).
   New *personal* accounts must run a closed test with at least 12 testers for 14 days before going to production; **internal testing** (up to 100 testers) works immediately.
2. In Play Console: **Create app** → name `Lekebytte`, default language Norwegian, App, Free.
3. Create a Google Cloud service account with access to the Play Console (Play Console → Users and permissions → invite the service-account email with "Release to testing tracks"), download its JSON key, and add it as GitHub secret `PLAY_SERVICE_ACCOUNT_JSON`.
4. Add the upload keystore as secrets (Claude can generate the keystore on this PC into a local file; you paste it into GitHub as `ANDROID_KEYSTORE_BASE64`, plus `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). Keep a backup of the keystore file and passwords outside GitHub.

### What Claude does
1. `npx cap add android` (works on Windows), set app name/package `no.lekebytte.app`, icons, permissions (camera, location), commit `android/`.
2. Remove or guard `PushNotifications.register()` on Android until `google-services.json` exists (on Android it crashes without Firebase).
3. Add `.github/workflows/android-play.yml`: Ubuntu runner, Node 22 + JDK 21, `npm ci`, `npm run build` with `VITE_SUPABASE_URL=https://api.lekebytte.no`, `npx cap sync android`, `./gradlew bundleRelease` signed with the upload key, then upload the `.aab` to the **internal** track (e.g. `r0adkll/upload-google-play`).
4. The **first** `.aab` must be uploaded by hand in Play Console (Testing → Internal testing → Create release) so Google registers the package name; after that the workflow uploads automatically. Opt in to Play App Signing when asked.
5. Testers: Internal testing → Testers → add email list → share the opt-in link; they install from the Play Store.
