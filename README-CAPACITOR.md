# Capacitor + FCM Setup Guide for ToySwap Norge

## ✅ Phase 1-5 Complete: Codebase Setup

Database, frontend integration, and edge functions are now set up! Next steps require external setup and native builds.

---

## 📱 Next Steps Overview

### Phase 6: Native Configuration (30 min)
### Phase 7: Testing & Deployment (varies)
### Phase 8: Secrets Management

---

## 🔧 Phase 6: Native Configuration

### 1. Initialize Capacitor Platforms

After downloading your project from Git:

```bash
npm install
npm run build
npx cap init
npx cap add ios
npx cap add android
```

### 2. Configure Firebase

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project: `ToySwap Norge`
3. Enable Cloud Messaging:
   - Go to **Project Settings** → **Cloud Messaging**
   - Enable **Cloud Messaging API**

#### For Android:
1. Add Android app in Firebase Console
2. Package name: `no.toyswap.app`
3. Download `google-services.json`
4. Place it in: `android/app/google-services.json`

#### For iOS:
1. Add iOS app in Firebase Console
2. Bundle ID: `no.toyswap.app`
3. Download `GoogleService-Info.plist`
4. Place it in: `ios/App/App/GoogleService-Info.plist`

### 3. Configure Push Notifications

#### iOS Configuration

1. Open `ios/App/App.xcworkspace` in Xcode
2. Add Push Notifications capability:
   - Select project → Signing & Capabilities
   - Click `+ Capability`
   - Add **Push Notifications**
   - Add **Background Modes** → Enable **Remote notifications**

3. Update `Info.plist`:
```xml
<key>UIBackgroundModes</key>
<array>
    <string>remote-notification</string>
</array>
```

#### Android Configuration

1. Update `android/app/build.gradle`:
```gradle
dependencies {
    // ... existing dependencies
    implementation 'com.google.firebase:firebase-messaging:23.1.0'
}

// Add at bottom
apply plugin: 'com.google.gms.google-services'
```

2. Update `android/build.gradle`:
```gradle
buildscript {
    dependencies {
        // ... existing dependencies
        classpath 'com.google.gms:google-services:4.3.15'
    }
}
```

3. Update `AndroidManifest.xml`:
```xml
<manifest>
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
    
    <application>
        <service
            android:name=".FirebaseMessagingService"
            android:exported="false">
            <intent-filter>
                <action android:name="com.google.firebase.MESSAGING_EVENT" />
            </intent-filter>
        </service>
    </application>
</manifest>
```

---

## 🧪 Phase 7: Testing & Deployment

### Local Testing

```bash
# Build the web app
npm run build

# Sync changes to native platforms
npx cap sync

# Run on iOS (requires Mac + Xcode)
npx cap run ios

# Run on Android (requires Android Studio)
npx cap run android
```

### Test Push Notifications

1. Log in to the app on a device/emulator
2. Grant notification permissions
3. Send a test message or offer
4. Verify push notification arrives

### Debugging

Check logs for FCM token registration:
```bash
# iOS
npx cap run ios --livereload

# Android
npx cap run android --livereload
```

---

## 🔐 Phase 8: Secrets Management (Firebase Admin SDK)

To actually send push notifications, you need Firebase Admin SDK credentials:

### 1. Generate Firebase Service Account

1. Go to Firebase Console → Project Settings → Service Accounts
2. Click **Generate New Private Key**
3. Download the JSON file

### 2. Add Secrets to Lovable Cloud

Extract these values from the JSON file and add them as secrets in your backend:

```
FIREBASE_PROJECT_ID: "your-project-id"
FIREBASE_CLIENT_EMAIL: "firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\
...\
-----END PRIVATE KEY-----\
"
```

### 3. Update Edge Function

The `send-notification` edge function needs Firebase Admin SDK implementation:

```typescript
// Add to send-notification/index.ts
import { initializeApp, cert } from "https://esm.sh/firebase-admin@11.5.0/app";
import { getMessaging } from "https://esm.sh/firebase-admin@11.5.0/messaging";

// Initialize Firebase Admin
const app = initializeApp({
  credential: cert({
    projectId: Deno.env.get('FIREBASE_PROJECT_ID'),
    clientEmail: Deno.env.get('FIREBASE_CLIENT_EMAIL'),
    privateKey: Deno.env.get('FIREBASE_PRIVATE_KEY')?.replace(/\n/g, '\n'),
  }),
});

// Send notifications
const messaging = getMessaging(app);
const results = await Promise.allSettled(
  tokens.map(({ token }) =>
    messaging.send({
      token,
      notification: { title, body },
      data,
    })
  )
);
```

---

## 📱 App Store Deployment

### iOS (App Store)

1. **Requirements:**
   - Apple Developer Account ($99/year)
   - Mac with Xcode

2. **Steps:**
   - Open project in Xcode
   - Configure signing & certificates
   - Archive the app
   - Upload to App Store Connect
   - Submit for review

### Android (Google Play)

1. **Requirements:**
   - Google Play Developer Account ($25 one-time)

2. **Steps:**
   - Generate signed APK/AAB in Android Studio
   - Upload to Google Play Console
   - Create beta track for testing
   - Submit for review

---

## 📝 Important Notes

### Hot Reload During Development

The `capacitor.config.ts` includes a development server URL for hot reload:
```typescript
server: {
  url: 'https://26b23cf5-19c7-4538-ac92-0875c8f62175.lovableproject.com?forceHideBadge=true',
  cleartext: true
}
```

**⚠️ Before production build, remove or comment out the `server` section!**

### Notification Permissions

Users must grant notification permissions. The app requests this automatically on first launch, but you can also:
- Go to Settings page
- Toggle notification preferences
- Re-request permissions if denied

### Deep Links

Notifications include deep links to specific pages:
- New messages → `/messages/:conversationId`
- New offers → `/offers/:offerId`
- Search matches → `/search?savedSearchId=:id`

---

## 🆘 Troubleshooting

### Notifications Not Arriving?

1. Check FCM token is registered in database (fcm_tokens table)
2. Verify Firebase Admin SDK secrets are set correctly
3. Check edge function logs for errors
4. Ensure notification preferences are enabled in Settings

### Build Errors?

```bash
# Clean and rebuild
npm run build
npx cap sync
```

### Permission Issues?

- iOS: Check Info.plist has background modes
- Android: Check AndroidManifest.xml has POST_NOTIFICATIONS permission

---

## 📚 Resources

- [Capacitor Docs](https://capacitorjs.com/docs)
- [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)
- [Push Notifications Plugin](https://capacitorjs.com/docs/apis/push-notifications)
- [Lovable Cloud Docs](https://docs.lovable.dev)

---

**Status:** ✅ Phase 1-5 Complete | 📱 Ready for Native Build (Phase 6-8)
