import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Info, AlertTriangle, CheckCircle, Megaphone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface Announcement {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
}

export function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadAnnouncements();

    const channel = supabase
      .channel('announcements-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
        loadAnnouncements();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const loadAnnouncements = async () => {
    const { data } = await supabase
      .from('announcements' as any)
      .select('id, title, body, type')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(3) as any;

    if (data) {
      const stored = JSON.parse(localStorage.getItem('dismissed_announcements') || '[]');
      setDismissed(new Set(stored));
      setAnnouncements(data);
    }
  };

  const handleDismiss = (id: string) => {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    localStorage.setItem('dismissed_announcements', JSON.stringify([...next]));
  };

  const visible = announcements.filter(a => !dismissed.has(a.id));
  if (visible.length === 0) return null;

  const typeStyles = {
    info: { bg: 'bg-primary/10 border-primary/20', icon: Info, color: 'text-primary' },
    warning: { bg: 'bg-warning/10 border-warning/20', icon: AlertTriangle, color: 'text-warning' },
    success: { bg: 'bg-success/10 border-success/20', icon: CheckCircle, color: 'text-success' },
    urgent: { bg: 'bg-destructive/10 border-destructive/20', icon: Megaphone, color: 'text-destructive' },
  };

  return (
    <div className="space-y-2 px-4">
      <AnimatePresence>
        {visible.map((a) => {
          const style = typeStyles[a.type] || typeStyles.info;
          const Icon = style.icon;

          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={cn("rounded-xl border p-3 flex items-start gap-3", style.bg)}
            >
              <Icon className={cn("w-5 h-5 flex-shrink-0 mt-0.5", style.color)} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{a.title}</p>
                <p className="text-xs text-muted-foreground">{a.body}</p>
              </div>
              <button onClick={() => handleDismiss(a.id)} className="p-1 rounded-lg hover:bg-background/50">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
