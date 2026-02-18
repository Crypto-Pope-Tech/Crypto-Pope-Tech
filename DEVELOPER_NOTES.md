# Crypto Pope — Developer Migration Notes

## Architecture Overview

The app is split into two isolated layers:

| Layer | Route | Access |
|-------|-------|--------|
| **Landing Page** | `/` | Public. No access to auth or app pages. |
| **Web App** | `/app/*` | Requires authentication. All features live here. |
| **Auth** | `/auth/*` | Only accessible via direct link (not linked from landing). |
| **Admin** | `/app/admin` | Requires `admin` role — not accessible from landing or normal nav. |

---

## Current Data Flow

All features currently use **Supabase** for real-time data through `src/lib/supabaseApi.ts`. Token price data uses static fallback values when the `price_cache` table is empty.

The legacy `src/lib/mockApi.ts` is **no longer imported** by any active page. It remains in the codebase for reference only and can be deleted.

---

## Free API Keys Needed for Full Real-Time Features

### 1. CoinGecko API (FREE tier)
- **Purpose**: Live token prices, market data, sparklines, trending coins
- **Free tier**: 10,000 calls/month (Demo plan)
- **Sign up**: https://www.coingecko.com/en/api
- **Env var**: `COINGECKO_API_KEY`
- **Used by**: `price-feed-updater` edge function, widget components

### 2. Binance API (FREE)
- **Purpose**: Real-time candlestick charts, order book depth, trade execution
- **Free tier**: Unlimited for market data; trading requires account
- **Sign up**: https://www.binance.com/en/my/settings/api-management
- **Env vars**: `BINANCE_API_KEY`, `BINANCE_SECRET_KEY` (already configured)
- **Used by**: `binance-market-data`, `binance-trading-bot` edge functions, TradePage

### 3. NOWPayments API (FREE tier)
- **Purpose**: Crypto deposit/withdrawal processing
- **Free tier**: Unlimited sandbox transactions
- **Sign up**: https://nowpayments.io/
- **Env var**: `NOWPAYMENTS_API_KEY` (already configured)
- **Used by**: `nowpayments-*` edge functions, DepositPage, WithdrawPage

### 4. Web Push (VAPID Keys — FREE, self-generated)
- **Purpose**: Push notifications for price alerts, transaction confirmations
- **Generate**: `npx web-push generate-vapid-keys`
- **Env vars**: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
- **Used by**: `usePushNotifications` hook, notification-sw.js

### 5. OpenAI / Anthropic API (PAID, optional)
- **Purpose**: AI Assistant chat feature
- **Env var**: `OPENAI_API_KEY` or use Lovable AI (built-in, usage-based)
- **Used by**: `ai-assistant` edge function

---

## Migration Checklist: Static → Real-Time

### Prices (Priority: HIGH)
- [ ] Set up `COINGECKO_API_KEY` secret
- [ ] Deploy `price-feed-updater` edge function on a cron (every 60s)
- [ ] Verify `price_cache` table populates with live data
- [ ] `fetchTokens()` in supabaseApi.ts already reads from `price_cache` — no code change needed

### Trading (Priority: HIGH)
- [ ] `BINANCE_API_KEY` + `BINANCE_SECRET_KEY` already configured
- [ ] Test `create-trade-order` edge function with real Binance sandbox
- [ ] Enable WebSocket streams in TradePage for live order book

### Deposits (Priority: HIGH)
- [ ] `NOWPAYMENTS_API_KEY` already configured
- [ ] Test `nowpayments-create-payment` with sandbox mode
- [ ] Set up `nowpayments-webhook` endpoint in NOWPayments dashboard

### Push Notifications (Priority: MEDIUM)
- [ ] Generate VAPID keys and add as secrets
- [ ] Update `notification-sw.js` with public VAPID key
- [ ] Test price alert push notifications end-to-end

### AI Assistant (Priority: LOW)
- [ ] Choose provider: Lovable AI (easiest) or OpenAI
- [ ] Configure API key if using OpenAI
- [ ] Test `ai-assistant` edge function

---

## PWA / Service Worker

The service worker (`public/sw.js`) implements:

| Strategy | Used For |
|----------|----------|
| **Cache-First** | Images, app shell (HTML/CSS/JS) |
| **Network-First** | Supabase API calls (5s timeout, then cache fallback) |
| **Stale-While-Revalidate** | Fonts, static JS/CSS bundles |

The app works offline for:
- Viewing cached portfolio data
- Browsing previously loaded pages
- Reading cached feed posts

Online-only features:
- Live trading
- Deposits/withdrawals
- Real-time price updates

---

## Removing Mock Data

The `src/mocks/` directory and `src/lib/mockApi.ts` are safe to delete. No active component imports from them. All data flows through `src/lib/supabaseApi.ts`.
