import { CapacitorConfig } from '@capacitor/cli';

// The native apps ship the built web bundle in `dist/` (no remote server.url),
// so they work offline-first and pass App Store review (guideline 4.2).
// The bundle talks to the backend set by VITE_SUPABASE_URL at build time
// (https://api.lekebytte.no for store builds; see .github/workflows/ios-testflight.yml).
const config: CapacitorConfig = {
  appId: 'no.lekebytte.app',
  appName: 'Lekebytte',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
