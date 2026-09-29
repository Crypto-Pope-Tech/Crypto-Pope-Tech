import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useLiveNotifications() {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) { setUnreadCount(0); return; }
    supabase.from('notification_history').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('read', false)
      .then(({ count }) => setUnreadCount(count ?? 0));
    const refreshCount = () => {
      void supabase.from('notification_history').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('read', false)
        .then(({ count }) => setUnreadCount(count ?? 0));
    };
    const channel = supabase.channel(`notifications:${user.id}`).on('postgres_changes', {
      event: '*', schema: 'public', table: 'notification_history', filter: `user_id=eq.${user.id}`,
    }, (payload) => {
      if (payload.eventType === 'INSERT') {
        const item = payload.new as { title?: string; body?: string; read?: boolean };
        refreshCount();
        toast(item.title ?? 'New notification', { description: item.body });
      } else refreshCount();
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);
  return unreadCount;
}