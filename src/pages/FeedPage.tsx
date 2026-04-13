import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MessageCircle, Send, Image as ImageIcon, X, Loader2, Plus } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { UserAvatar } from '@/components/UserAvatar';
import { EmptyState } from '@/components/EmptyState';
import { PostSkeleton } from '@/components/VaultSkeleton';
import { Button } from '@/components/ui/button';
import { PullToRefresh } from '@/components/PullToRefresh';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  fetchPosts, fetchTrendingTraders, togglePostLike, toggleFollow, createPost,
  isFollowing, hasUserLikedPost, type Post, type Profile,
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
      const [postsData, tradersData] = await Promise.all([fetchPosts(), fetchTrendingTraders()]);
      if (user) {
        const postsWithLikes = await Promise.all(postsData.map(async (post) => ({ ...post, isLiked: await hasUserLikedPost(post.id, user.id) })));
        setPosts(postsWithLikes);
        const tradersWithFollow = await Promise.all(tradersData.map(async (trader) => ({ ...trader, isFollowing: await isFollowing(user.id, trader.user_id) })));
        setTraders(tradersWithFollow.filter(t => t.user_id !== user.id));
      } else {
        setPosts(postsData.map(p => ({ ...p, isLiked: false })));
        setTraders(tradersData.map(t => ({ ...t, isFollowing: false })));
      }
    } catch (error) { console.error('Failed to load data:', error); } finally { setIsLoading(false); }
  }, [user]);

  useEffect(() => {
    loadData();
    const channel = supabase.channel('posts-realtime').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async (payload) => {
      const { data: profile } = await supabase.from('profiles').select('user_id, display_name, username, avatar_url').eq('user_id', payload.new.user_id).single();
      const newPost: Post & { isLiked: boolean } = { ...payload.new as Post, profile: profile || undefined, isLiked: false };
      setPosts(prev => [newPost, ...prev]);
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [loadData]);

  const handleRefresh = useCallback(async () => { await loadData(); onToast('Feed refreshed!', 'success'); }, [loadData, onToast]);
  
  const handleLike = useCallback(async (postId: string) => {
    if (!user) { onToast('Please log in to like posts', 'error'); return; }
    try {
      const newLikeState = await togglePostLike(postId, user.id);
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, isLiked: newLikeState, likes_count: newLikeState ? p.likes_count + 1 : p.likes_count - 1 } : p));
    } catch { onToast('Failed to like post', 'error'); }
  }, [user, onToast]);
  
  const handleFollow = useCallback(async (traderId: string) => {
    if (!user) { onToast('Please log in', 'error'); return; }
    try {
      const newState = await toggleFollow(user.id, traderId);
      setTraders(prev => prev.map(t => t.user_id === traderId ? { ...t, isFollowing: newState } : t));
      onToast(newState ? 'Following!' : 'Unfollowed', 'success');
    } catch { onToast('Failed to update follow', 'error'); }
  }, [user, onToast]);
  
  const handlePost = async () => {
    if (!composerContent.trim() || !user) return;
    setIsPosting(true);
    try {
      const newPost = await createPost(user.id, composerContent);
      if (newPost) { setPosts(prev => [{ ...newPost, isLiked: false }, ...prev]); setComposerContent(''); setShowComposer(false); onToast('Posted!', 'success'); }
    } catch { onToast('Failed to create post', 'error'); } finally { setIsPosting(false); }
  };
  
  const formatTimeAgo = (dateString: string) => {
    const diff = Date.now() - new Date(dateString).getTime();
    const m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), d = Math.floor(diff / 86400000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m`;
    if (h < 24) return `${h}h`;
    return `${d}d`;
  };
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar title="Community" />
      
      <div className="px-4 py-4 space-y-5 max-w-lg mx-auto pb-28">
        {/* Trending Traders */}
        <section>
          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">Trending Traders</h3>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-shrink-0 w-[100px] h-[130px] shimmer rounded-2xl" />)
            ) : traders.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm w-full">No traders to show</div>
            ) : (
              traders.map((trader) => (
                <motion.div key={trader.id} whileHover={{ scale: 1.02 }}
                  className="flex-shrink-0 w-[100px] bg-card rounded-2xl p-3 border border-border/30 text-center"
                >
                  <UserAvatar initials={trader.display_name?.substring(0, 2).toUpperCase() || 'U'} size="lg" className="mx-auto" />
                  <p className="font-medium text-xs mt-2 truncate">{trader.display_name || 'User'}</p>
                  <Button
                    variant={trader.isFollowing ? "outline" : "default"}
                    size="sm"
                    className={cn("w-full mt-2 rounded-xl text-[10px] h-7", !trader.isFollowing && "bg-accent hover:bg-accent/90")}
                    onClick={() => handleFollow(trader.user_id)}
                  >
                    {trader.isFollowing ? 'Following' : 'Follow'}
                  </Button>
                </motion.div>
              ))
            )}
          </div>
        </section>
        
        {/* Posts */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Latest Posts</h3>
            {user && (
              <Button size="sm" className="rounded-xl h-8 text-xs bg-accent hover:bg-accent/90" onClick={() => setShowComposer(true)}>
                <Plus className="w-3.5 h-3.5 mr-1" />Post
              </Button>
            )}
          </div>
          
          <div className="space-y-3">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <PostSkeleton key={i} />)
            ) : posts.length === 0 ? (
              <EmptyState type="feed" title="No Posts Yet" description="Be the first to share your thoughts with the community" />
            ) : (
              posts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="bg-card rounded-2xl p-4 border border-border/30"
                >
                  <div className="flex items-start gap-3">
                    <UserAvatar initials={post.profile?.display_name?.substring(0, 2).toUpperCase() || 'U'} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm truncate">{post.profile?.display_name || 'User'}</span>
                        <span className="text-[10px] text-muted-foreground flex-shrink-0">{formatTimeAgo(post.created_at)}</span>
                      </div>
                      <p className="text-sm mt-1.5 whitespace-pre-wrap leading-relaxed">{post.content}</p>
                      
                      <div className="flex items-center gap-5 mt-3 pt-2.5 border-t border-border/20">
                        <button onClick={() => handleLike(post.id)}
                          className={cn("flex items-center gap-1.5 text-xs transition-colors", post.isLiked ? "text-destructive" : "text-muted-foreground hover:text-destructive")}
                        >
                          <Heart className={cn("w-4 h-4", post.isLiked && "fill-current")} />
                          <span className="tabular-nums">{post.likes_count}</span>
                        </button>
                        <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                          <MessageCircle className="w-4 h-4" /><span className="tabular-nums">{post.comments_count}</span>
                        </button>
                        <button className="text-muted-foreground hover:text-foreground transition-colors ml-auto">
                          <Send className="w-4 h-4" />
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
      
      {/* Post Composer */}
      <AnimatePresence>
        {showComposer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => !isPosting && setShowComposer(false)} />
            <motion.div initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl p-4 pb-safe border-t border-border/30"
            >
              <div className="flex justify-center mb-3"><div className="w-10 h-1 rounded-full bg-border" /></div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">Create Post</h3>
                <button onClick={() => !isPosting && setShowComposer(false)} disabled={isPosting} className="p-2 rounded-full hover:bg-secondary">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex gap-3">
                <UserAvatar initials={user?.email?.substring(0, 2).toUpperCase() || 'U'} />
                <textarea value={composerContent} onChange={(e) => setComposerContent(e.target.value)}
                  placeholder="What's on your mind?" className="flex-1 bg-secondary/50 rounded-xl p-3 min-h-[100px] resize-none focus:outline-none focus:ring-1 focus:ring-accent text-sm"
                  maxLength={500} disabled={isPosting}
                />
              </div>
              <div className="flex items-center justify-between mt-3">
                <button className="p-2 rounded-xl hover:bg-secondary text-muted-foreground"><ImageIcon className="w-5 h-5" /></button>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-muted-foreground">{composerContent.length}/500</span>
                  <Button onClick={handlePost} disabled={!composerContent.trim() || isPosting} className="rounded-xl h-9 px-5 bg-accent hover:bg-accent/90">
                    {isPosting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Post'}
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
