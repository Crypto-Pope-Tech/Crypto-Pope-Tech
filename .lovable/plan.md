

# Crypto Pope -- Complete Fixes and Enhancements Plan

## Issues Identified and Root Causes

### 1. Biometric Login Returns "Edge Function returned a non-2xx status code"
**Root cause:** The `biometric-login` edge function on line 40 does a PostgREST join: `.select('*, profiles!inner(...)')`. However, there is NO foreign key relationship between `biometric_credentials` and `profiles` in the database. PostgREST requires FK relationships for joins.
**Error from logs:** `Could not find a relationship between 'biometric_credentials' and 'profiles' in the schema cache`

**Fix:** Rewrite the biometric-login edge function to do TWO separate queries instead of a join:
1. Query `biometric_credentials` by `credential_id` to get `user_id`
2. Query `profiles` by `user_id` to get email
3. Then use `supabase.auth.admin.generateLink` and `verifyOtp` to create a session

The current approach of `verifyOtp` with `token_hash` from `generateLink` also likely fails because the server-side Supabase client cannot create browser sessions. Instead, return the email and a signed JWT or use `admin.getUserById` + custom token approach. The simplest reliable approach: store the user's email+password hash encrypted in a secure manner, OR use `signInWithPassword` by storing encrypted credentials server-side. The most practical fix: use `admin.generateLink` to get the `action_link`, extract the OTP token, and return it so the client can call `verifyOtp` with `type: 'email'` and `token_hash`.

### 2. Deposit Returns "Edge Function returned a non-2xx status code"
**Root cause:** The `nowpayments-create-payment` function appears deployed but has never been called successfully (zero logs). The function code looks correct. The most likely cause is the NowPayments API key is invalid or sandbox vs production mismatch. The function sends to `https://api.nowpayments.io/v1` (production), but the user may be using sandbox keys.

**Fix:**
- Add error logging to the function
- Add a test endpoint to verify API key validity
- Check if the user is on sandbox (should use `https://api-sandbox.nowpayments.io/v1`) or production

### 3. Real-time WebSocket Price Feeds
**Current state:** The `price_cache` table exists and realtime subscriptions are already set up in `useRealtimePrices.ts` and `PriceTicker.tsx`. However, the `price-feed-scheduler` returns 500 (CoinGecko 429 Too Many Requests).

**Fix:**
- Add rate limiting/caching to the price feed scheduler to avoid CoinGecko 429 errors
- Add exponential backoff and fallback to cached data
- Ensure the `price_cache` table is published to `supabase_realtime`

### 4. Landing Page "Start with $10,000 demo balance" Text
**Fix:** Remove this leftover demo text from `LandingPage.tsx` line 188.

### 5. Copy Trading -- Become a Copy Trader
**Current state:** `copy_traders` table is empty (demo data already deleted). Users can follow traders but cannot register as traders themselves.

**Fix:** Add a "Become a Copy Trader" flow:
- Frontend: Add a button/section in `CopyTradingPage.tsx` for users to register as copy traders
- Backend: Insert into `copy_traders` table with user's profile data
- Validation: Require minimum trade history or account age

### 6. Transaction History -- Remove Demo Data
**Current state:** `TransactionHistoryPage.tsx` already queries real data from Supabase. No demo data in code. The page shows whatever is in the `transactions` table.

**Fix:** No code changes needed -- the data cleanup migration already ran. If there are stale demo transactions, a new migration will clean them.

---

## Implementation Details

### Phase 1: Fix Biometric Login (Critical)

**File: `supabase/functions/biometric-login/index.ts`**
- Remove the broken PostgREST join (`profiles!inner`)
- Query `biometric_credentials` and `profiles` separately
- Use `supabase.auth.admin.generateLink({ type: 'magiclink', email })` to get the token
- Extract `hashed_token` from the response
- Return it to the client so the client can call `supabase.auth.verifyOtp({ token_hash, type: 'email' })`

**File: `src/pages/auth/LoginPage.tsx`**
- After receiving `token_hash` from the edge function, call `supabase.auth.verifyOtp({ token_hash, type: 'email' })` on the client side to create a valid session

### Phase 2: Fix Deposit/NowPayments Integration

**File: `supabase/functions/nowpayments-create-payment/index.ts`**
- Add better error handling and logging
- Support both sandbox and production URLs via an environment variable or auto-detection
- Add a minimum amount check per the NowPayments API requirements (call GET minimum payment amount first)

**File: `src/pages/DepositPage.tsx`**
- Fix the `checkPaymentStatus` function which currently makes a double request (lines 103-135): first invokes edge function then also does a raw fetch. Clean this up to use only `supabase.functions.invoke`
- Improve error messages to show the actual NowPayments error

### Phase 3: Real-time Price Feeds

**File: `supabase/functions/price-feed-scheduler/index.ts`**
- Add retry logic with exponential backoff for CoinGecko 429 errors
- Use `COINGECKO_API_KEY` for authenticated requests (higher rate limits)
- Only update prices that are stale (older than 5 minutes)
- Return cached data when rate limited

**Migration: Enable Realtime**
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.price_cache;
```

### Phase 4: Copy Trader Registration

**File: `src/pages/CopyTradingPage.tsx`**
- Add a "Become a Copy Trader" card/button
- When clicked, insert the user into `copy_traders` with their profile data
- Show trader's own stats if they are already registered
- Display current traders list from real data

### Phase 5: Landing Page Cleanup

**File: `src/pages/LandingPage.tsx`**
- Remove "Start with $10,000 demo balance" text (line 188)
- Replace with something like "Free to sign up - No minimum deposit"
- Modernize the design with cleaner spacing, fewer sections, more whitespace
- Add space-themed gradient backgrounds for a sleek, modern look

### Phase 6: Admin Dashboard Enhancements

**File: `src/pages/admin/AdminDashboard.tsx`**
- Add a "System Health" panel showing edge function status
- Add deposit/withdrawal analytics chart
- Add user growth chart over time
- Improve the visual design with cleaner cards and better spacing

### Phase 7: Send/Receive Crypto

**New files / modifications:**
- Add a "Send" page that allows users to send crypto to other Crypto Pope users (internal transfer) or to external wallets (via NowPayments payout)
- Add a "Receive" page that generates a deposit address via NowPayments
- Validate sender has sufficient balance before allowing send
- Create transaction records for both sender and receiver

### Summary of Changes

| Priority | Area | Change |
|----------|------|--------|
| Critical | Biometric Login | Fix broken PostgREST join, use separate queries |
| Critical | Biometric Login | Return token_hash for client-side session creation |
| High | NowPayments Deposit | Fix double-request bug, add better error handling |
| High | Price Feeds | Add rate limit handling, enable realtime publication |
| High | Landing Page | Remove demo balance text, modernize design |
| Medium | Copy Trading | Add "Become a Copy Trader" registration flow |
| Medium | Admin Dashboard | Add analytics charts and system health panel |
| Medium | Send/Receive | Implement internal transfers and external sends with balance validation |
| Low | Transaction History | Already queries real data; no changes needed |

