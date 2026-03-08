

# Crypto Pope -- Production Readiness & Full Feature Audit Plan

## Current State Summary

After a thorough review of the entire codebase, here is where things stand:

**Working (frontend + backend wired up):**
- Authentication (login, signup, forgot password) with redirect to `/app`
- Dashboard with real-time price subscriptions via `useRealtimePrices`
- Price feed scheduler with CoinGecko (retry logic, caching, rate limit handling)
- Client-side price refresh every 5 minutes via `usePriceRefresh`
- Deposit via NowPayments (crypto deposits with QR code + polling)
- Withdrawal via NowPayments payout
- Earn page (subscribe to earn, view yields)
- Copy Trading (view traders, subscribe, register as trader)
- Transfer page (send/receive with PIN verification)
- Community feed (posts, likes, comments)
- Widget grid with drag reorder
- Admin dashboard with stats, user management, withdrawal approvals
- Transaction history, notifications, price alerts, settings
- Trading bot page, AI assistant page

**Not production-ready / needs fixes:**
1. `price_cache` table may not be in `supabase_realtime` publication (real-time won't fire)
2. Daily yield cron job not set up (no `pg_cron` schedule exists)
3. The `COINGECKO_API_KEY` secret exists in Supabase config but NOT in the fetched secrets -- needs verification
4. `DepositPage` line 104-113 uses raw `fetch()` with hardcoded anon key instead of `supabase.functions.invoke()`
5. `WithdrawPage` "Done" button navigates to `/` (landing page) instead of `/app`
6. Landing page still says "Start with $10,000 demo balance" -- already fixed to "No minimum deposit" per earlier check
7. No Content Security Policy or rate limiting headers on the frontend

---

## Implementation Plan

### 1. Enable Real-Time Price Updates (Database Change)
Run SQL migration to add `price_cache` to the realtime publication:
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.price_cache;
```
This makes `useRealtimePrices` actually fire when prices update.

### 2. Set Up Daily Yield Cron Job (SQL Insert)
Use `pg_cron` + `pg_net` to schedule the `process-daily-yields` edge function to run daily at midnight UTC:
```sql
SELECT cron.schedule(
  'process-daily-yields',
  '0 0 * * *',
  $$ SELECT net.http_post(
    url:='https://wtpfzaahkimvohpvyhrh.supabase.co/functions/v1/process-daily-yields',
    headers:='{"Content-Type":"application/json","Authorization":"Bearer <anon_key>"}'::jsonb,
    body:='{}'::jsonb
  ) $$
);
```
This automates the 50% daily yield (25% user / 25% platform).

### 3. Fix DepositPage Payment Status Check
Replace the raw `fetch()` call (lines 102-129) with `supabase.functions.invoke('nowpayments-payment-status', { body: { payment_id } })`. This removes the hardcoded anon key and uses proper auth.

### 4. Fix WithdrawPage "Done" Navigation
Change line 217 from `navigate('/')` to `navigate('/app')`.

### 5. Harden Security
- **Add CSP meta tag** in `index.html` restricting scripts to self + Supabase
- **Add rate limiting** to edge functions (check `rate_limits` table before processing)
- **Sanitize all user inputs** -- audit forms for XSS via `encodeURIComponent` on wallet addresses
- **Add HTTPS-only cookie flags** where applicable
- **Add request validation** to all edge functions (check content-type, validate JSON schema)

### 6. Improve Price Feed Reliability  
Update `price-feed-scheduler` to use `x-cg-demo-api-key` header (for free/demo tier) instead of `x-cg-pro-api-key` (pro tier). The current code uses the wrong header for the demo API key, which means the key isn't being sent correctly.

### 7. Add Two Significant Improvements

**A. Portfolio Analytics Widget on Admin Dashboard**
Add a system-wide portfolio summary card showing:
- Total assets under management (AUM) across all users
- Total daily yield distributed
- Active earn subscriptions count
- Revenue from platform yield (25% cut)

**B. Real-Time Transaction Feed on Homepage**
Add a live activity ticker on the homepage showing recent platform-wide transactions (deposits, trades) in real-time via Supabase subscriptions, similar to how exchanges show live trades. This builds trust and shows the platform is active.

### 8. Production Hardening Checklist
- Verify `COINGECKO_API_KEY`, `NOWPAYMENTS_API_KEY`, `BINANCE_API_KEY` secrets are set and valid
- Ensure all edge functions return proper error codes (not 500 for validation errors)
- Add `try/catch` guards around all Supabase queries in frontend pages
- Remove any `console.log` statements that leak sensitive data
- Ensure `verify_jwt = false` is set in config.toml for all functions (already done)

---

## Files to Modify

| File | Change |
|------|--------|
| `src/pages/DepositPage.tsx` | Replace raw fetch with `supabase.functions.invoke` |
| `src/pages/WithdrawPage.tsx` | Fix "Done" nav to `/app` |
| `supabase/functions/price-feed-scheduler/index.ts` | Fix API key header from `x-cg-pro-api-key` to `x-cg-demo-api-key` |
| `index.html` | Add CSP meta tag |
| `src/pages/HomePage.tsx` | Add live activity ticker component |
| `src/pages/admin/AdminDashboard.tsx` | Add AUM/yield analytics cards |
| SQL migration | Enable realtime on `price_cache` |
| SQL insert | Create `pg_cron` schedule for daily yields |

