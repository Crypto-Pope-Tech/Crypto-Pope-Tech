/**
 * Supabase API Module for Crypto Pope
 * 
 * This module provides real database queries using Supabase.
 */

import { supabase } from '@/integrations/supabase/client';
import { fetchMarketAssets } from '@/lib/marketData';

// Types matching database schema
export interface Token {
  id: string;
  symbol: string;
  name: string;
  icon: string;
  color: string;
  price: number;
  change24h: number;
  sparkline: number[];
}

export interface Position {
  id: string;
  wallet_id: string;
  token: string;
  qty: number;
  acquired_at: string;
  fiat_value_at_purchase: number | null;
  lot_reference: string | null;
}

export interface WalletHolding {
  wallet_id: string;
  token: string;
  total_qty: number;
  earliest_acquired_at: string;
  days_held: number;
}

export interface Transaction {
  id: string;
  wallet_id: string;
  type: 'deposit' | 'withdrawal' | 'trade' | 'transfer' | 'send' | 'receive';
  token: string;
  amount: number;
  fee: number | null;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  created_at: string;
  metadata: unknown;
}

export interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  profile?: {
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  };
}

export interface Profile {
  id: string;
  user_id: string;
  username: string | null;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  kyc_status: 'none' | 'pending' | 'approved' | 'rejected' | null;
  referral_code: string | null;
  created_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  currency: string | null;
  balance: number | null;
  type: 'custodial' | 'noncustodial' | null;
  wallet_address: string | null;
}

// Static token data (until we have a tokens table)
const STATIC_TOKENS: Token[] = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', icon: '₿', color: '#F7931A', price: 43250, change24h: 2.34, sparkline: [42100, 42300, 41800, 42500, 43000, 42800, 43250] },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', icon: 'Ξ', color: '#627EEA', price: 2280.5, change24h: -1.12, sparkline: [2350, 2320, 2290, 2310, 2270, 2295, 2280] },
  { id: 'tether', symbol: 'USDT', name: 'Tether', icon: '₮', color: '#26A17B', price: 1.00, change24h: 0.01, sparkline: [1, 1, 1, 1, 1, 1, 1] },
  { id: 'usdc', symbol: 'USDC', name: 'USD Coin', icon: '$', color: '#2775CA', price: 1.00, change24h: 0.01, sparkline: [1, 1, 1, 1, 1, 1, 1] },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', icon: 'B', color: '#F3BA2F', price: 312.50, change24h: 1.85, sparkline: [305, 308, 306, 310, 311, 309, 312.5] },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', icon: 'X', color: '#23292F', price: 0.62, change24h: 3.45, sparkline: [0.59, 0.60, 0.58, 0.61, 0.60, 0.61, 0.62] },
  { id: 'solana', symbol: 'SOL', name: 'Solana', icon: '◎', color: '#9945FF', price: 98.75, change24h: 5.67, sparkline: [92, 94, 93, 96, 97, 95, 98.75] },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', icon: '₳', color: '#0033AD', price: 0.52, change24h: -0.45, sparkline: [0.54, 0.53, 0.52, 0.53, 0.51, 0.52, 0.52] },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', icon: 'Ð', color: '#C2A633', price: 0.085, change24h: 2.10, sparkline: [0.082, 0.083, 0.081, 0.084, 0.083, 0.084, 0.085] },
  { id: 'avalanche', symbol: 'AVAX', name: 'Avalanche', icon: 'A', color: '#E84142', price: 35.20, change24h: 3.21, sparkline: [33, 34, 33.5, 34.5, 35, 34.8, 35.2] },
  { id: 'polkadot', symbol: 'DOT', name: 'Polkadot', icon: '●', color: '#E6007A', price: 7.25, change24h: -0.88, sparkline: [7.4, 7.3, 7.2, 7.35, 7.28, 7.3, 7.25] },
  { id: 'polygon', symbol: 'MATIC', name: 'Polygon', icon: 'M', color: '#8247E5', price: 0.92, change24h: 1.55, sparkline: [0.89, 0.90, 0.88, 0.91, 0.90, 0.91, 0.92] },
  { id: 'chainlink', symbol: 'LINK', name: 'Chainlink', icon: '⬡', color: '#2A5ADA', price: 14.80, change24h: 4.12, sparkline: [14.0, 14.2, 14.1, 14.5, 14.6, 14.7, 14.8] },
  { id: 'litecoin', symbol: 'LTC', name: 'Litecoin', icon: 'Ł', color: '#BFBBBB', price: 72.30, change24h: 0.95, sparkline: [71, 71.5, 71.2, 72, 71.8, 72.1, 72.3] },
  { id: 'uniswap', symbol: 'UNI', name: 'Uniswap', icon: '🦄', color: '#FF007A', price: 6.15, change24h: -1.30, sparkline: [6.3, 6.25, 6.2, 6.28, 6.18, 6.2, 6.15] },
  { id: 'shiba-inu', symbol: 'SHIB', name: 'Shiba Inu', icon: 'S', color: '#FFA409', price: 0.0000092, change24h: 1.78, sparkline: [0.0000089, 0.000009, 0.0000088, 0.0000091, 0.000009, 0.0000091, 0.0000092] },
];

// Fetch tokens with live prices from CoinGecko first, then Supabase price_cache fallback
export const fetchTokens = async (): Promise<Token[]> => {
  try {
    const liveAssets = await fetchMarketAssets(STATIC_TOKENS.map((token) => token.symbol));
    if (liveAssets.length > 0) {
      return STATIC_TOKENS.map((token) => {
        const live = liveAssets.find((asset) => asset.symbol.toUpperCase() === token.symbol.toUpperCase());
        return live ? {
          ...token,
          id: live.id,
          name: live.name || token.name,
          price: live.price,
          change24h: live.change24h,
          sparkline: live.sparkline.length ? live.sparkline : token.sparkline,
        } : token;
      });
    }

    const { data: priceData } = await supabase
      .from('price_cache')
      .select('*');

    if (priceData && priceData.length > 0) {
      return STATIC_TOKENS.map(token => {
        const price = priceData.find(p => p.token.toUpperCase() === token.symbol.toUpperCase());
        return price ? { ...token, price: Number(price.price_usd), change24h: Number(price.change_24h) || token.change24h } : token;
      });
    }
    return STATIC_TOKENS;
  } catch (error) {
    console.error('Error fetching tokens:', error);
    return STATIC_TOKENS;
  }
};

export const fetchTokens = async (): Promise<Token[]> => {
  try {
    const { data: priceData } = await supabase
      .from('price_cache')
      .select('*');
    
    if (priceData && priceData.length > 0) {
      return STATIC_TOKENS.map(token => {
        // Case-insensitive match for token symbol
        const price = priceData.find(p => 
          p.token.toUpperCase() === token.symbol.toUpperCase()
        );
        if (price) {
          return {
            ...token,
            price: Number(price.price_usd),
            change24h: Number(price.change_24h) || token.change24h,
          };
        }
        return token;
      });
    }
    return STATIC_TOKENS;
  } catch (error) {
    console.error('Error fetching tokens:', error);
    return STATIC_TOKENS;
  }
};

export const fetchToken = async (tokenId: string): Promise<Token | null> => {
  const tokens = await fetchTokens();
  return tokens.find(t => t.id === tokenId) || null;
};

// Fetch user's wallet
export const fetchUserWallet = async (userId: string): Promise<Wallet | null> => {
  const { data, error } = await supabase
    .from('wallets')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error) {
    console.error('Error fetching wallet:', error);
    return null;
  }
  return data;
};

// Fetch user's positions (grouped holdings)
export const fetchWalletHoldings = async (walletId: string): Promise<WalletHolding[]> => {
  const { data, error } = await supabase
    .from('wallet_token_holding')
    .select('*')
    .eq('wallet_id', walletId);
  
  if (error) {
    console.error('Error fetching holdings:', error);
    return [];
  }
  
  return (data || []).map(h => ({
    wallet_id: h.wallet_id!,
    token: h.token!,
    total_qty: Number(h.total_qty),
    earliest_acquired_at: h.earliest_acquired_at!,
    days_held: h.days_held || 0,
  }));
};

// Fetch individual positions (lots)
export const fetchPositions = async (walletId: string): Promise<Position[]> => {
  const { data, error } = await supabase
    .from('positions')
    .select('*')
    .eq('wallet_id', walletId)
    .order('acquired_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching positions:', error);
    return [];
  }
  
  return data || [];
};

// Fetch user's transactions
export const fetchTransactions = async (walletId: string): Promise<Transaction[]> => {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('wallet_id', walletId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching transactions:', error);
    return [];
  }
  
  return (data || []).map(tx => ({
    ...tx,
    type: tx.type as Transaction['type'],
    status: tx.status as Transaction['status'],
  }));
};

// Calculate portfolio value
export const fetchPortfolioValue = async (walletId: string): Promise<{
  totalValue: number;
  change24h: number;
  changePercent: number;
}> => {
  const [tokens, holdings, wallet] = await Promise.all([
    fetchTokens(),
    fetchWalletHoldings(walletId),
    supabase.from('wallets').select('balance').eq('id', walletId).single(),
  ]);
  
  let totalValue = Number(wallet.data?.balance) || 0; // Start with USD balance
  let previousValue = totalValue;
  
  holdings.forEach(holding => {
    const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
    if (token) {
      const currentValue = holding.total_qty * token.price;
      const prevPrice = token.price / (1 + token.change24h / 100);
      totalValue += currentValue;
      previousValue += holding.total_qty * prevPrice;
    }
  });
  
  const change24h = totalValue - previousValue;
  const changePercent = previousValue > 0 ? (change24h / previousValue) * 100 : 0;
  
  return { totalValue, change24h, changePercent };
};

// Fetch social posts with profiles
export const fetchPosts = async (): Promise<Post[]> => {
  const { data: postsData, error: postsError } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  
  if (postsError) {
    console.error('Error fetching posts:', postsError);
    return [];
  }
  
  if (!postsData || postsData.length === 0) {
    return [];
  }
  
  // Fetch profiles for all post authors
  const userIds = [...new Set(postsData.map(p => p.user_id))];
  const { data: profilesData } = await supabase
    .from('profiles')
    .select('user_id, display_name, username, avatar_url')
    .in('user_id', userIds);
  
  const profilesMap = new Map(
    (profilesData || []).map(p => [p.user_id, p])
  );
  
  return postsData.map(post => ({
    ...post,
    profile: profilesMap.get(post.user_id) || null,
  }));
};

// Check if user has liked a post
export const hasUserLikedPost = async (postId: string, userId: string): Promise<boolean> => {
  const { data } = await supabase
    .from('likes')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .single();
  
  return !!data;
};

// Toggle like on a post
export const togglePostLike = async (postId: string, userId: string): Promise<boolean> => {
  const isLiked = await hasUserLikedPost(postId, userId);
  
  if (isLiked) {
    await supabase
      .from('likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return false;
  } else {
    await supabase
      .from('likes')
      .insert({ post_id: postId, user_id: userId });
    return true;
  }
};

// Create a new post
export const createPost = async (userId: string, content: string): Promise<Post | null> => {
  const { data, error } = await supabase
    .from('posts')
    .insert({
      user_id: userId,
      content,
    })
    .select('*')
    .single();
  
  if (error) {
    console.error('Error creating post:', error);
    return null;
  }
  
  // Fetch the profile for this user
  const { data: profileData } = await supabase
    .from('profiles')
    .select('user_id, display_name, username, avatar_url')
    .eq('user_id', userId)
    .single();
  
  return {
    ...data,
    profile: profileData || null,
  };
};

// Fetch trending profiles (users with most followers)
export const fetchTrendingTraders = async (): Promise<Profile[]> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .limit(10);
  
  if (error) {
    console.error('Error fetching trending traders:', error);
    return [];
  }
  
  return data || [];
};

// Check if user is following another user
export const isFollowing = async (followerId: string, userId: string): Promise<boolean> => {
  const { data } = await supabase
    .from('followers')
    .select('id')
    .eq('follower_id', followerId)
    .eq('user_id', userId)
    .single();
  
  return !!data;
};

// Toggle follow
export const toggleFollow = async (followerId: string, userId: string): Promise<boolean> => {
  const following = await isFollowing(followerId, userId);
  
  if (following) {
    await supabase
      .from('followers')
      .delete()
      .eq('follower_id', followerId)
      .eq('user_id', userId);
    return false;
  } else {
    await supabase
      .from('followers')
      .insert({ follower_id: followerId, user_id: userId });
    return true;
  }
};

// Get follower count for a user
export const getFollowerCount = async (userId: string): Promise<number> => {
  const { count } = await supabase
    .from('followers')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);
  
  return count || 0;
};

// Submit a trade order via edge function
export const submitTrade = async (trade: {
  token: string;
  side: 'buy' | 'sell';
  fiatAmount?: number;
  amount?: number;
  price: number;
}): Promise<{ success: boolean; error?: string; data?: any }> => {
  const { data, error } = await supabase.functions.invoke('create-trade-order', {
    body: {
      type: trade.side,
      token: trade.token,
      amount: trade.amount,
      fiat_amount: trade.fiatAmount,
      use_fiat_amount: !!trade.fiatAmount,
      price_per_unit: trade.price,
    },
  });
  
  if (error) {
    console.error('Error submitting trade:', error);
    return { success: false, error: error.message };
  }
  
  if (data?.error) {
    return { success: false, error: data.error };
  }
  
  return { success: true, data };
};

// Create a withdrawal request
export const createWithdrawal = async (
  userId: string,
  amount: number,
  destination: string,
  token: string = 'USD'
): Promise<{ success: boolean; error?: string }> => {
  const { error } = await supabase
    .from('withdrawals')
    .insert({
      user_id: userId,
      amount,
      destination,
      token,
      status: 'pending',
    });
  
  if (error) {
    console.error('Error creating withdrawal:', error);
    return { success: false, error: error.message };
  }
  
  return { success: true };
};

// Fetch user's withdrawals
export const fetchWithdrawals = async (userId: string) => {
  const { data, error } = await supabase
    .from('withdrawals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching withdrawals:', error);
    return [];
  }
  
  return data || [];
};

// Subscribe to real-time post updates
export const subscribeToPostUpdates = (callback: (post: Post) => void) => {
  return supabase
    .channel('posts-updates')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'posts',
      },
      async (payload) => {
        const newPost = payload.new as { id: string; user_id: string; content: string; image_url: string | null; likes_count: number; comments_count: number; created_at: string };
        
        // Fetch profile for this post
        const { data: profileData } = await supabase
          .from('profiles')
          .select('user_id, display_name, username, avatar_url')
          .eq('user_id', newPost.user_id)
          .single();
        
        callback({
          ...newPost,
          profile: profileData || null,
        });
      }
    )
    .subscribe();
};

// Subscribe to price updates
export const subscribeToPriceUpdates = (callback: (token: string, price: number) => void) => {
  return supabase
    .channel('price-updates')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'price_cache',
      },
      (payload) => {
        const data = payload.new as { token: string; price_usd: number };
        callback(data.token, Number(data.price_usd));
      }
    )
    .subscribe();
};
