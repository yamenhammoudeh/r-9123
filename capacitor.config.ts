import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'no.toyswap.app',
  appName: 'ToySwap Norge',
  webDir: 'dist',
  server: {
    url: 'https://26b23cf5-19c7-4538-ac92-0875c8f62175.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert']
    }
  },
  // Deep link configuration for OAuth
  appUrlScheme: 'no.toyswap.app'
};

export default config;
