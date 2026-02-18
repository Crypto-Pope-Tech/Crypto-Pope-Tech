import { useState, useEffect } from 'react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRealtimePrices } from '@/hooks/useRealtimePrices';
import {
  Bell,
  BellOff,
  Plus,
  TrendingUp,
  TrendingDown,
  Trash2,
  Edit,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

interface PriceAlert {
  id: string;
  token: string;
  target_price: number;
  condition: 'above' | 'below';
  is_active: boolean;
  triggered_at: string | null;
  created_at: string;
}

const TOKENS = ['BTC', 'ETH', 'SOL', 'XRP', 'BNB', 'ADA', 'DOGE', 'MATIC', 'DOT', 'LINK'];

export default function PriceAlertsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>({});
  
  // Form state
  const [newAlert, setNewAlert] = useState({
    token: 'BTC',
    target_price: '',
    condition: 'above' as 'above' | 'below',
  });

  // Subscribe to real-time price updates
  useRealtimePrices((token, price) => {
    setPrices(prev => ({ ...prev, [token]: price }));
  });

  useEffect(() => {
    if (user) {
      fetchAlerts();
      fetchCurrentPrices();
    }
  }, [user]);

  const fetchAlerts = async () => {
    try {
      const { data, error } = await supabase
        .from('price_alerts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAlerts((data || []).map(d => ({
        ...d,
        condition: d.condition as 'above' | 'below'
      })));
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCurrentPrices = async () => {
    const { data } = await supabase
      .from('price_cache')
      .select('token, price_usd');
    
    if (data) {
      const priceMap: Record<string, number> = {};
      data.forEach(p => {
        priceMap[p.token.toUpperCase()] = Number(p.price_usd);
      });
      setPrices(priceMap);
    }
  };

  const handleCreateAlert = async () => {
    if (!user || !newAlert.target_price) return;

    try {
      const { error } = await supabase
        .from('price_alerts')
        .insert({
          user_id: user.id,
          token: newAlert.token,
          target_price: parseFloat(newAlert.target_price),
          condition: newAlert.condition,
        });

      if (error) throw error;

      toast({
        title: 'Alert Created',
        description: `You'll be notified when ${newAlert.token} goes ${newAlert.condition} $${newAlert.target_price}`,
      });

      setShowCreate(false);
      setNewAlert({ token: 'BTC', target_price: '', condition: 'above' });
      fetchAlerts();
    } catch (error) {
      console.error('Error creating alert:', error);
      toast({
        title: 'Error',
        description: 'Failed to create alert',
        variant: 'destructive',
      });
    }
  };

  const handleToggleAlert = async (alert: PriceAlert) => {
    try {
      const { error } = await supabase
        .from('price_alerts')
        .update({ is_active: !alert.is_active })
        .eq('id', alert.id);

      if (error) throw error;

      setAlerts(prev => prev.map(a => 
        a.id === alert.id ? { ...a, is_active: !a.is_active } : a
      ));
    } catch (error) {
      console.error('Error toggling alert:', error);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('price_alerts')
        .delete()
        .eq('id', alertId);

      if (error) throw error;

      setAlerts(prev => prev.filter(a => a.id !== alertId));
      toast({ title: 'Alert Deleted' });
    } catch (error) {
      console.error('Error deleting alert:', error);
    }
  };

  const formatPrice = (price: number) => {
    return price >= 1 ? `$${price.toLocaleString()}` : `$${price.toFixed(4)}`;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <TopBar title="Price Alerts" showBack />
      
      <div className="p-4 space-y-4">
        {/* Header with Create Button */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Your Alerts</h2>
            <p className="text-sm text-muted-foreground">
              {alerts.filter(a => a.is_active).length} active alerts
            </p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-1" />
                New Alert
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Price Alert</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Token</Label>
                  <Select 
                    value={newAlert.token} 
                    onValueChange={(value) => setNewAlert(prev => ({ ...prev, token: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TOKENS.map(token => (
                        <SelectItem key={token} value={token}>
                          <div className="flex items-center justify-between w-full">
                            <span>{token}</span>
                            {prices[token] && (
                              <span className="text-muted-foreground ml-2">
                                {formatPrice(prices[token])}
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {prices[newAlert.token] && (
                    <p className="text-xs text-muted-foreground">
                      Current price: {formatPrice(prices[newAlert.token])}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Condition</Label>
                  <Select 
                    value={newAlert.condition} 
                    onValueChange={(value: 'above' | 'below') => setNewAlert(prev => ({ ...prev, condition: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="above">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-success" />
                          Price goes above
                        </div>
                      </SelectItem>
                      <SelectItem value="below">
                        <div className="flex items-center gap-2">
                          <TrendingDown className="w-4 h-4 text-destructive" />
                          Price drops below
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Target Price (USD)</Label>
                  <Input
                    type="number"
                    placeholder="Enter target price"
                    value={newAlert.target_price}
                    onChange={(e) => setNewAlert(prev => ({ ...prev, target_price: e.target.value }))}
                  />
                </div>

                <Button onClick={handleCreateAlert} className="w-full" disabled={!newAlert.target_price}>
                  Create Alert
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Alerts List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-16 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">No Price Alerts</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create alerts to get notified when prices reach your targets
              </p>
              <Button onClick={() => setShowCreate(true)}>
                <Plus className="w-4 h-4 mr-1" />
                Create Your First Alert
              </Button>
            </CardContent>
          </Card>
        ) : (
          <AnimatePresence>
            {alerts.map((alert, index) => {
              const currentPrice = prices[alert.token];
              const distance = currentPrice 
                ? ((alert.target_price - currentPrice) / currentPrice * 100).toFixed(1)
                : null;
              const isTriggered = alert.triggered_at !== null;

              return (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className={!alert.is_active ? 'opacity-60' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            alert.condition === 'above' ? 'bg-success/10' : 'bg-destructive/10'
                          }`}>
                            {alert.condition === 'above' ? (
                              <TrendingUp className="w-5 h-5 text-success" />
                            ) : (
                              <TrendingDown className="w-5 h-5 text-destructive" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{alert.token}</span>
                              {isTriggered && (
                                <Badge variant="default" className="bg-success/10 text-success border-0">
                                  <Check className="w-3 h-3 mr-1" />
                                  Triggered
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {alert.condition === 'above' ? 'Above' : 'Below'} {formatPrice(alert.target_price)}
                            </p>
                            {currentPrice && !isTriggered && (
                              <p className="text-xs text-muted-foreground">
                                Current: {formatPrice(currentPrice)} ({distance}% away)
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Switch
                            checked={alert.is_active}
                            onCheckedChange={() => handleToggleAlert(alert)}
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteAlert(alert.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      <SecondaryNav />
    </div>
  );
}
