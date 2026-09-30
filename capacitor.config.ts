import type { CapacitorConfig } from '@capacitor/cli';

// When CAP_SERVER_URL is set (e.g. by the GitHub Action), the app opens that hosted site.
// Otherwise the website is bundled inside the app, so screens still open while offline.
const remoteUrl = process.env.CAP_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: 'com.popetechnologies.cryptopope',
  appName: 'Crypto Pope',
  webDir: 'dist',
  backgroundColor: '#080B10',
  ...(remoteUrl
    ? { server: { url: remoteUrl.replace(/\/$/, '') + '/auth/login', cleartext: false } }
    : {}),
  android: {
    backgroundColor: '#080B10',
    allowMixedContent: false,
  },
};

export default config;
