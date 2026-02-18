/**
 * Mock API Module for Crypto Pope
 * 
 * This module simulates network requests with configurable latency.
 * All API calls should go through this module.
 * 
 * TODO: Replace mock implementations with real API calls
 * When connecting to a real backend:
 * 1. Replace the mock data imports with actual fetch calls
 * 2. Add proper error handling and retry logic
 * 3. Implement authentication headers
 * 4. Update response types to match your API schema
 */

import tokensData from '@/mocks/tokens.json';
import positionsData from '@/mocks/positions.json';
import transactionsData from '@/mocks/transactions.json';
import postsData from '@/mocks/posts.json';
import usersData from '@/mocks/users.json';

// Types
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

export interface Lot {
  id: string;
  amount: number;
  acquiredAt: string;
  acquiredPrice: number;
}

export interface Position {
  id: string;
  userId: string;
  tokenId: string;
  lots: Lot[];
}

export interface Transaction {
  id: string;
  userId: string;
  tokenId: string;
  type: 'buy' | 'sell' | 'deposit' | 'withdraw' | 'send' | 'receive';
  amount: number;
  price: number;
  total: number;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  image: string | null;
  likes: number;
  comments: number;
  isLiked: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  referralCode: string;
  createdAt: string;
  kycStatus: 'pending' | 'verified' | 'rejected';
  settings: {
    twoFactorEnabled: boolean;
    notifications: boolean;
    biometricLogin: boolean;
  };
}

export interface TrendingTrader {
  id: string;
  name: string;
  avatar: string;
  followers: number;
  weeklyReturn: number;
  isFollowing: boolean;
}

// Simulated network delay
const simulateLatency = () => 
  new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 1000));

// Calculate days held from earliest lot
export const calculateDaysHeld = (lots: Lot[]): number => {
  if (!lots.length) return 0;
  const earliest = lots.reduce((min, lot) => 
    new Date(lot.acquiredAt) < new Date(min.acquiredAt) ? lot : min
  );
  return Math.floor((Date.now() - new Date(earliest.acquiredAt).getTime()) / 86400000);
};

// Calculate total balance for a position
export const calculatePositionBalance = (lots: Lot[]): number => 
  lots.reduce((sum, lot) => sum + lot.amount, 0);

// API Functions
// TODO: Replace with real API endpoints

export const fetchTokens = async (): Promise<Token[]> => {
  await simulateLatency();
  return tokensData as Token[];
};

export const fetchToken = async (tokenId: string): Promise<Token | null> => {
  await simulateLatency();
  return (tokensData as Token[]).find(t => t.id === tokenId) || null;
};

export const fetchPositions = async (): Promise<Position[]> => {
  await simulateLatency();
  return positionsData as Position[];
};

export const fetchTransactions = async (): Promise<Transaction[]> => {
  await simulateLatency();
  return transactionsData as Transaction[];
};

export const fetchPosts = async (): Promise<Post[]> => {
  await simulateLatency();
  return postsData as Post[];
};

export const fetchCurrentUser = async (): Promise<User> => {
  await simulateLatency();
  return usersData.currentUser as User;
};

export const fetchTrendingTraders = async (): Promise<TrendingTrader[]> => {
  await simulateLatency();
  return usersData.trendingTraders as TrendingTrader[];
};

// Portfolio calculations
export const fetchPortfolioValue = async (): Promise<{
  totalValue: number;
  change24h: number;
  changePercent: number;
}> => {
  await simulateLatency();
  const tokens = tokensData as Token[];
  const positions = positionsData as Position[];
  
  let totalValue = 0;
  let previousValue = 0;
  
  positions.forEach(pos => {
    const token = tokens.find(t => t.id === pos.tokenId);
    if (token) {
      const balance = calculatePositionBalance(pos.lots);
      const currentValue = balance * token.price;
      const prevPrice = token.price / (1 + token.change24h / 100);
      totalValue += currentValue;
      previousValue += balance * prevPrice;
    }
  });
  
  const change24h = totalValue - previousValue;
  const changePercent = previousValue > 0 ? (change24h / previousValue) * 100 : 0;
  
  return { totalValue, change24h, changePercent };
};

// Optimistic trade submission
let mockTransactions = [...transactionsData] as Transaction[];

export const submitTrade = async (trade: {
  tokenId: string;
  type: 'buy' | 'sell';
  amount: number;
  price: number;
}): Promise<Transaction> => {
  // Simulate network delay
  await simulateLatency();
  
  const newTx: Transaction = {
    id: `tx-${Date.now()}`,
    userId: 'user-1',
    tokenId: trade.tokenId,
    type: trade.type,
    amount: trade.amount,
    price: trade.price,
    total: trade.amount * trade.price,
    status: 'completed',
    createdAt: new Date().toISOString(),
  };
  
  mockTransactions = [newTx, ...mockTransactions];
  return newTx;
};

// Post interactions
let mockPosts = [...postsData] as Post[];

export const togglePostLike = async (postId: string): Promise<Post> => {
  await simulateLatency();
  
  const post = mockPosts.find(p => p.id === postId);
  if (!post) throw new Error('Post not found');
  
  post.isLiked = !post.isLiked;
  post.likes += post.isLiked ? 1 : -1;
  
  return { ...post };
};

export const createPost = async (content: string): Promise<Post> => {
  await simulateLatency();
  
  const newPost: Post = {
    id: `post-${Date.now()}`,
    userId: 'user-1',
    userName: 'Alex Chen',
    userAvatar: 'AC',
    content,
    image: null,
    likes: 0,
    comments: 0,
    isLiked: false,
    createdAt: new Date().toISOString(),
  };
  
  mockPosts = [newPost, ...mockPosts];
  return newPost;
};

// Follow/unfollow traders
let mockTraders = [...usersData.trendingTraders] as TrendingTrader[];

export const toggleFollow = async (traderId: string): Promise<TrendingTrader> => {
  await simulateLatency();
  
  const trader = mockTraders.find(t => t.id === traderId);
  if (!trader) throw new Error('Trader not found');
  
  trader.isFollowing = !trader.isFollowing;
  trader.followers += trader.isFollowing ? 1 : -1;
  
  return { ...trader };
};

// Admin mock functions (for /admin-mock route)
export const fetchPendingApprovals = async () => {
  await simulateLatency();
  return [
    { id: 'approval-1', type: 'deposit', userId: 'user-7', amount: 10000, status: 'pending', createdAt: '2025-01-02T10:00:00Z' },
    { id: 'approval-2', type: 'withdraw', userId: 'user-8', amount: 5000, status: 'pending', createdAt: '2025-01-02T09:30:00Z' },
  ];
};

export const approveTransaction = async (approvalId: string): Promise<void> => {
  await simulateLatency();
  // Mock approval - in real app, this would update the backend
  console.log(`Approved: ${approvalId}`);
};

export const rejectTransaction = async (approvalId: string): Promise<void> => {
  await simulateLatency();
  console.log(`Rejected: ${approvalId}`);
};
