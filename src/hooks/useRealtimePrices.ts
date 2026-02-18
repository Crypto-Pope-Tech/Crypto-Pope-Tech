import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface PriceUpdate {
  token: string;
  price_usd: number;
  change_24h: number | null;
}

/**
 * Hook to subscribe to real-time price updates from the price_cache table.
 * @param onPriceUpdate - Callback function called when a price updates
 * @returns void
 */
export function useRealtimePrices(
  onPriceUpdate: (token: string, price: number, change24h: number) => void
) {
  useEffect(() => {
    const channel = supabase
      .channel('price-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'price_cache',
        },
        (payload) => {
          const newData = payload.new as PriceUpdate;
          if (newData && newData.token && newData.price_usd) {
            onPriceUpdate(
              newData.token,
              Number(newData.price_usd),
              Number(newData.change_24h) || 0
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [onPriceUpdate]);
}
