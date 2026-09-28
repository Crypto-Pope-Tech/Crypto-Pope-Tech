import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.popetechnologies.cryptopope',
  appName: 'Crypto Pope',
  webDir: 'dist',
  backgroundColor: '#080B10',
  server: {
    url: 'https://e5a285f9-7126-4436-89dc-a1915d691b70.lovableproject.com?forceHideBadge=true',
    cleartext: false,
  },
  android: {
    backgroundColor: '#080B10',
    allowMixedContent: false,
  },
};

export default config;