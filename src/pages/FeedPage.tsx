import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MessageCircle, Send, Image as ImageIcon, X, Loader2, Bot, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { UserAvatar } from '@/components/UserAvatar';
import { VaultBadge } from '@/components/VaultBadge';
import { PostSkeleton } from '@/components/VaultSkeleton';
import { Button } from '@/components/ui/button';
import { PullToRefresh } from '@/components/PullToRefresh';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  fetchPosts, 
  fetchTrendingTraders,
  togglePostLike,
  toggleFollow,
  createPost,
  isFollowing,
  hasUserLikedPost,
  type Post,
  type Profile,
} from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';

interface FeedPageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function FeedPage({ onToast }: FeedPageProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [posts, setPosts] = useState<(Post & { isLiked?: boolean })[]>([]);
  const [traders, setTraders] = useState<(Profile & { isFollowing?: boolean })[]>([]);
  const [showComposer, setShowComposer] = useState(false);
  const [composerContent, setComposerContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  
  const loadData = useCallback(async () => {
    try {
      const [postsData, tradersData] = await Promise.all([
        fetchPosts(),
        fetchTrendingTraders(),
      ]);
      
      // Check which posts are liked by current user
      if (user) {
        const postsWithLikes = await Promise.all(
          postsData.map(async (post) => ({
            ...post,
            isLiked: await hasUserLikedPost(post.id, user.id),
          }))
        );
        setPosts(postsWithLikes);
        
        // Check which traders are followed
        const tradersWithFollow = await Promise.all(
          tradersData.map(async (trader) => ({
            ...trader,
            isFollowing: await isFollowing(user.id, trader.user_id),
          }))
        );
        setTraders(tradersWithFollow.filter(t => t.user_id !== user.id));
      } else {
        setPosts(postsData.map(p => ({ ...p, isLiked: false })));
        setTraders(tradersData.map(t => ({ ...t, isFollowing: false })));
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
    
    // Subscribe to real-time post updates
    const channel = supabase
      .channel('posts-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'posts',
        },
        async (payload) => {
          // Fetch the profile for the new post
          const { data: profile } = await supabase
            .from('profiles')
            .select('user_id, display_name, username, avatar_url')
            .eq('user_id', payload.new.user_id)
            .single();
          
          const newPost: Post & { isLiked: boolean } = {
            ...payload.new as Post,
            profile: profile || undefined,
            isLiked: false,
          };
          
          setPosts(prev => [newPost, ...prev]);
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const handleRefresh = useCallback(async () => {
    await loadData();
    onToast('Feed refreshed!', 'success');
  }, [loadData, onToast]);
  
  const handleLike = useCallback(async (postId: string) => {
    if (!user) {
      onToast('Please log in to like posts', 'error');
      return;
    }
    
    try {
      const newLikeState = await togglePostLike(postId, user.id);
      setPosts(prev => prev.map(p => {
        if (p.id === postId) {
          return {
            ...p,
            isLiked: newLikeState,
            likes_count: newLikeState ? p.likes_count + 1 : p.likes_count - 1,
          };
        }
        return p;
      }));
    } catch (error) {
      onToast('Failed to like post', 'error');
    }
  }, [user, onToast]);
  
  const handleFollow = useCallback(async (traderId: string) => {
    if (!user) {
      onToast('Please log in to follow users', 'error');
      return;
    }
    
    try {
      const newFollowState = await toggleFollow(user.id, traderId);
      setTraders(prev => prev.map(t => 
        t.user_id === traderId ? { ...t, isFollowing: newFollowState } : t
      ));
      onToast(newFollowState ? 'Following!' : 'Unfollowed', 'success');
    } catch (error) {
      onToast('Failed to update follow', 'error');
    }
  }, [user, onToast]);
  
  const handlePost = async () => {
    if (!composerContent.trim() || !user) return;
    
    setIsPosting(true);
    try {
      const newPost = await createPost(user.id, composerContent);
      if (newPost) {
        setPosts(prev => [{ ...newPost, isLiked: false }, ...prev]);
        setComposerContent('');
        setShowComposer(false);
        onToast('Posted!', 'success');
      }
    } catch (error) {
      onToast('Failed to create post', 'error');
    } finally {
      setIsPosting(false);
    }
  };
  
  const formatTimeAgo = (dateString: string) => {
    const diff = Date.now() - new Date(dateString).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar title="Feed" />
      
      <div className="px-4 py-4 space-y-6 max-w-lg mx-auto pb-28">
        {/* Quick Links */}
        <section className="grid grid-cols-2 gap-3">
          <Link
            to="/app/assistant"
            className="card-interactive p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm leading-tight">AI Assistant</p>
              <p className="text-xs text-muted-foreground">Trading help</p>
            </div>
          </Link>

          <Link
            to="/app/support"
            className="card-interactive p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm leading-tight">Support</p>
              <p className="text-xs text-muted-foreground">FAQs & guides</p>
            </div>
          </Link>
        </section>

        {/* Trending Traders */}
        <section>
          <h3 className="font-semibold mb-3">Trending Traders</h3>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-36 h-40 shimmer rounded-2xl" />
              ))
            ) : traders.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm w-full">
                No traders to show
              </div>
            ) : (
              traders.map((trader) => (
                <motion.div
                  key={trader.id}
                  whileHover={{ scale: 1.02 }}
                  className="flex-shrink-0 w-36 bg-card rounded-2xl p-4 shadow-card text-center"
                >
                  <UserAvatar 
                    initials={trader.display_name?.substring(0, 2).toUpperCase() || trader.username?.substring(0, 2).toUpperCase() || 'U'} 
                    size="lg" 
                    className="mx-auto" 
                  />
                  <p className="font-medium text-sm mt-2 truncate">{trader.display_name || trader.username || 'User'}</p>
                  <VaultBadge variant="success" size="sm" className="mt-1">
                    Active
                  </VaultBadge>
                  <Button
                    variant={trader.isFollowing ? "outline" : "default"}
                    size="sm"
                    className="w-full mt-2 rounded-xl text-xs h-8"
                    onClick={() => handleFollow(trader.user_id)}
                  >
                    {trader.isFollowing ? 'Following' : 'Follow'}
                  </Button>
                </motion.div>
              ))
            )}
          </div>
        </section>
        
        {/* Create Post Button */}
        {user && (
          <Button
            onClick={() => setShowComposer(true)}
            className="w-full h-12 rounded-2xl btn-accent"
          >
            Share your thoughts
          </Button>
        )}
        
        {/* Posts Feed */}
        <section>
          <h3 className="font-semibold mb-3">Latest Posts</h3>
          <div className="space-y-4">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <PostSkeleton key={i} />
              ))
            ) : posts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No posts yet. Be the first to share!</p>
              </div>
            ) : (
              posts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-card rounded-2xl p-4 shadow-card"
                >
                  <div className="flex items-start gap-3">
                    <UserAvatar 
                      initials={post.profile?.display_name?.substring(0, 2).toUpperCase() || 'U'} 
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold truncate">
                          {post.profile?.display_name || post.profile?.username || 'User'}
                        </span>
                        <span 
                          className="text-xs text-muted-foreground"
                          title={new Date(post.created_at).toLocaleString()}
                        >
                          {formatTimeAgo(post.created_at)}
                        </span>
                      </div>
                      <p className="text-sm mt-2 whitespace-pre-wrap">{post.content}</p>
                      
                      {/* Actions */}
                      <div className="flex items-center gap-4 mt-4">
                        <button
                          onClick={() => handleLike(post.id)}
                          className={cn(
                            "flex items-center gap-1.5 text-sm transition-colors",
                            post.isLiked ? "text-destructive" : "text-muted-foreground hover:text-destructive"
                          )}
                          aria-label={post.isLiked ? 'Unlike' : 'Like'}
                        >
                          <Heart className={cn("w-5 h-5", post.isLiked && "fill-current")} />
                          <span className="tabular-nums">{post.likes_count}</span>
                        </button>
                        <button
                          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                          aria-label="Comment"
                        >
                          <MessageCircle className="w-5 h-5" />
                          <span className="tabular-nums">{post.comments_count}</span>
                        </button>
                        <button
                          className="text-muted-foreground hover:text-foreground transition-colors ml-auto"
                          aria-label="Share"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </div>
      
      {/* Post Composer Modal */}
      <AnimatePresence>
        {showComposer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => !isPosting && setShowComposer(false)}
            />
            
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl p-4 pb-safe"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg">Create Post</h3>
                <button
                  onClick={() => !isPosting && setShowComposer(false)}
                  disabled={isPosting}
                  className="p-2 rounded-full hover:bg-secondary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex gap-3">
                <UserAvatar initials={user?.email?.substring(0, 2).toUpperCase() || 'U'} />
                <textarea
                  value={composerContent}
                  onChange={(e) => setComposerContent(e.target.value)}
                  placeholder="What's on your mind?"
                  className="flex-1 bg-secondary rounded-xl p-3 min-h-[120px] resize-none focus:outline-none focus:ring-2 focus:ring-accent"
                  maxLength={500}
                  disabled={isPosting}
                />
              </div>
              
              <div className="flex items-center justify-between mt-4">
                <button
                  className="p-2 rounded-xl hover:bg-secondary text-muted-foreground"
                  aria-label="Add image"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {composerContent.length}/500
                  </span>
                  <Button
                    onClick={handlePost}
                    disabled={!composerContent.trim() || isPosting}
                    className="rounded-xl"
                  >
                    {isPosting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Post'
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </PullToRefresh>
  );
}
