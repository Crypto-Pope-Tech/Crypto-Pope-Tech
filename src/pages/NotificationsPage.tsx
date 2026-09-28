import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  TrendingUp, 
  Users, 
  Gift,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

const iconMap: Record<string, { icon: typeof Bell; color: string; bg: string }> = {
  deposit: { icon: ArrowDownToLine, color: 'text-success', bg: 'bg-success/10' },
  withdrawal: { icon: ArrowUpFromLine, color: 'text-warning', bg: 'bg-warning/10' },
  price_alert: { icon: TrendingUp, color: 'text-accent', bg: 'bg-accent/10' },
  copy_trade: { icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
  yield: { icon: Gift, color: 'text-accent', bg: 'bg-accent/10' },
  welcome: { icon: Sparkles, color: 'text-primary', bg: 'bg-primary/10' },
  system: { icon: Bell, color: 'text-muted-foreground', bg: 'bg-secondary' },
};

export function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
    if (!user) return;
    const channel = supabase.channel(`notification-page:${user.id}`).on('postgres_changes', {
      event: '*', schema: 'public', table: 'notification_history', filter: `user_id=eq.${user.id}`,
    }, (payload) => {
      if (payload.eventType === 'INSERT') {
        const item = payload.new as Notification;
        setNotifications((current) => [item, ...current.filter((existing) => existing.id !== item.id)]);
      } else if (payload.eventType === 'UPDATE') {
        const item = payload.new as Notification;
        setNotifications((current) => current.map((existing) => existing.id === item.id ? item : existing));
      }
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const loadNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      
      setNotifications(data?.map(n => ({
        ...n,
        data: (n.data as Record<string, unknown>) || {}
      })) || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.read)
    : notifications;

  const markAsRead = async (id: string) => {
    try {
      await supabase
        .from('notification_history')
        .update({ read: true })
        .eq('id', id);

      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, read: true } : n
      ));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    
    try {
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
      
      await supabase
        .from('notification_history')
        .update({ read: true })
        .in('id', unreadIds);

      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const formatTime = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar 
        title="Notifications" 
        showBack 
        rightContent={
          unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={markAllAsRead}
              className="text-xs text-accent"
            >
              Mark all read
            </Button>
          )
        }
      />
      
      <div className="flex-1 overflow-y-auto pb-24">
        {/* Filter tabs */}
        <div className="px-4 py-3 border-b border-border/50">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                filter === 'all' 
                  ? "bg-accent text-accent-foreground" 
                  : "bg-secondary text-muted-foreground"
              )}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2",
                filter === 'unread' 
                  ? "bg-accent text-accent-foreground" 
                  : "bg-secondary text-muted-foreground"
              )}
            >
              Unread
              {unreadCount > 0 && (
                <span className={cn(
                  "px-1.5 py-0.5 rounded-full text-xs",
                  filter === 'unread' ? "bg-accent-foreground/20" : "bg-accent text-accent-foreground"
                )}>
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Notifications list */}
        <div className="px-4 py-2">
          <AnimatePresence>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-4 rounded-xl bg-card border border-border/50 animate-pulse">
                    <div className="flex gap-3">
                      <div className="w-10 h-10 rounded-xl bg-muted" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded w-1/3" />
                        <div className="h-3 bg-muted rounded w-2/3" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNotifications.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16"
              >
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                  <Bell className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">
                  {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                </p>
              </motion.div>
            ) : (
              filteredNotifications.map((notification, index) => {
                const iconConfig = iconMap[notification.type] || iconMap.system;
                const Icon = iconConfig.icon;

                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -100 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => markAsRead(notification.id)}
                    className={cn(
                      "flex items-start gap-3 p-4 rounded-xl mb-2 cursor-pointer transition-colors",
                      notification.read 
                        ? "bg-card border border-border/50" 
                        : "bg-accent/5 border border-accent/20"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                      iconConfig.bg
                    )}>
                      <Icon className={cn("w-5 h-5", iconConfig.color)} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className={cn(
                          "font-semibold text-sm truncate",
                          !notification.read && "text-accent"
                        )}>
                          {notification.title}
                        </h4>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatTime(notification.created_at)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {notification.body}
                      </p>
                    </div>

                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>

      <SecondaryNav />
    </div>
  );
}
