import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Client-side price refresh hook.
 * Calls the price-feed-scheduler edge function at specified intervals.
 * This is a fallback for environments without pg_cron (Supabase free tier).
 */
export function usePriceRefresh(intervalMs = 300000) { // 5 minutes default
  const isRefreshing = useRef(false);

  useEffect(() => {
    const refreshPrices = async () => {
      if (isRefreshing.current) return;
      
      isRefreshing.current = true;
      try {
        const { error } = await supabase.functions.invoke('price-feed-scheduler');
        if (error) {
          console.error('Price refresh failed:', error);
        } else {
          console.log('Prices refreshed successfully');
        }
      } catch (error) {
        console.error('Price refresh error:', error);
      } finally {
        isRefreshing.current = false;
      }
    };

    // Initial refresh on mount
    refreshPrices();
    
    // Set up interval for periodic refresh
    const interval = setInterval(refreshPrices, intervalMs);
    
    return () => clearInterval(interval);
  }, [intervalMs]);
}
