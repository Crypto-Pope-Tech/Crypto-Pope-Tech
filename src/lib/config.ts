/**
 * Crypto Pope Configuration
 * 
 * Feature flags and configuration constants.
 */

export const CONFIG = {
  // Feature toggles
  ENABLE_ADMIN_MOCK: true,
  USE_REAL_API: false,
  
  // API Configuration
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://api.cryptopope.app',
  
  // PWA Configuration
  APP_NAME: 'Crypto Pope',
  APP_TAGLINE: 'Trade. Earn. Grow.',
  APP_DESCRIPTION: 'Your smart crypto trading platform with up to 50% daily rewards',
  
  // UI Configuration
  TOAST_DURATION: 3000,
  SKELETON_DELAY: 300,
  
  // Refresh intervals
  FEED_REFRESH_INTERVAL: 30000,
  PRICE_REFRESH_INTERVAL: 10000,
} as const;
