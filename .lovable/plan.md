# Crypto Pope Mobile Completion Plan

## Goal
Deliver an Android-first Crypto Pope app wrapper, retain iOS home-screen installation with controlled offline support, fix the blocked money flows, expose every major feature through a fifth “More” tab, improve live notifications, and replace all Soundzy/SWG branding with Pope Technologies.

## Build scope

### 1. Fix the transaction blockers
- Align Swap requests with the trade service contract and stop a two-step swap from silently leaving a user half-converted if the second action fails.
- Add a six-digit transaction PIN confirmation sheet to Withdraw and include the PIN in payout requests.
- Update Transfer validation for the selected network: EVM, Bitcoin, Solana, Tron, XRP, Litecoin, Dogecoin, Cardano, and supported stablecoin networks.
- Require and forward the PIN for every external transfer; preserve the existing threshold policy for internal transfers.
- Improve server error display so users see the real rejection reason instead of a generic failure.

### 2. Add the fifth “More” navigation tab
- Replace Profile in the five-item bar with More while keeping Profile inside the new sheet.
- Build a native-style bottom sheet grouped into Trade & Earn, Money, and Account & Security.
- Link Swap, Copy Trading, Trading Bot, Price Alerts, AI Assistant, Transfer, Deposit, Withdraw, Referrals, Transaction History, KYC, Settings, Notifications, Support, and Profile.
- Add subtle haptic feedback to navigation and PIN keypad actions when supported.

### 3. Make notifications live
- Subscribe to the signed-in user’s notification records with cleanup on sign-out/unmount.
- Show an unread badge in the app and a heads-up toast when a new deposit, transfer, yield, trade, or announcement arrives.
- Keep background push separate from offline app caching so notification delivery remains intact.

### 4. Controlled offline and install behavior
- Replace the unsafe hand-written app-shell worker with the supported generated offline worker.
- Never register offline caching in development, Lovable preview, embedded previews, or when `?sw=off` is present.
- Use network-first navigation, exclude OAuth paths, cache only safe same-origin assets, and retain the dedicated notification worker.
- Cache the latest portfolio/watchlist display for read-only offline viewing and show a clear offline banner. Financial actions remain disabled offline and are never queued.
- Show install guidance only on iPhone/iPad Safari. Do not show any Android PWA install banner or browser-install CTA.

### 5. Create the Android native wrapper
- Add Capacitor Android support with the required project configuration and the current sandbox URL for live preview testing.
- Use Crypto Pope as the app name, favicon-derived launcher/adaptive icons, dark splash styling, safe-area handling, native status/navigation-bar styling, hardware back behavior, and external-app routing for WhatsApp.
- Add package scripts and concise Android Studio instructions for producing APK/AAB files after export and sync.
- The wrapper will contain no visible Lovable branding.

### 6. Rebrand and metadata cleanup
- Replace every user-visible Soundzy World Global/SWG/Soundzy reference with Pope Technologies while preserving the Crypto Pope product name.
- Set “Pope Technologies” as creator/publisher attribution in app-facing legal/about/metadata surfaces.
- Remove Lovable social-image references and ensure title, description, Open Graph, Twitter, manifest, and icon metadata are app-specific.

## Technical details
- Market pricing continues to use free public Binance/CoinGecko data with the existing shared Supabase price cache; no paid API key will be added.
- Crypto payouts still require a valid NowPayments key already stored by the project. Fiat remains a clearly identified manual/WhatsApp flow until a real fiat provider exists; no instant-credit simulation will be presented as real.
- Existing Supabase row-level policies remain authoritative. Client-side checks are treated as usability checks, not financial authorization.
- Offline mode is read-only for balances and market snapshots. Withdrawals, swaps, transfers, deposits, and account/security changes require a live connection.
- Android wrapper source will be committed to the project. A signed production APK/AAB cannot be produced without the owner’s signing key; an unsigned/debug build can be generated where the Android toolchain is available.

## Verification
- Exercise swap request shape, withdrawal PIN, internal transfer, and external transfer validation through the real UI.
- Verify the More sheet and routes on mobile sizing, haptics fallback, live unread badge, offline indicator, and iOS-only install guidance.
- Confirm the offline worker does not register on the Lovable preview and no Android install prompt appears.
- Inspect branding globally, run the project test/build checks, inspect current diagnostics, and validate the key screens in Chromium at mobile and desktop sizes.
