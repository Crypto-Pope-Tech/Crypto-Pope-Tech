import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bot, Play, Pause, Settings, TrendingUp, TrendingDown, 
  Activity, Zap, AlertTriangle, Shield, Lock, Loader2,
  BarChart3, ArrowUpDown, Grid3X3, Repeat
} from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface TradingBotPageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

interface BotStrategy {
  id: string;
  name: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high';
  dailyReturn: string;
  winRate: string;
  isActive: boolean;
  icon: any;
  pair: string;
  investment: string;
  stopLoss: string;
}

const defaultStrategies: BotStrategy[] = [
  {
    id: 'dca',
    name: 'DCA Bot',
    description: 'Dollar-cost averaging — automatically buy at regular intervals to reduce timing risk.',
    riskLevel: 'low',
    dailyReturn: '0.5-2%',
    winRate: '78%',
    isActive: false,
    icon: Repeat,
    pair: 'BTCUSDT',
    investment: '100',
    stopLoss: '5',
  },
  {
    id: 'grid',
    name: 'Grid Trading',
    description: 'Place buy/sell grid orders to profit from market volatility within a price range.',
    riskLevel: 'medium',
    dailyReturn: '1-5%',
    winRate: '72%',
    isActive: false,
    icon: Grid3X3,
    pair: 'ETHUSDT',
    investment: '500',
    stopLoss: '8',
  },
  {
    id: 'momentum',
    name: 'Momentum Bot',
    description: 'Follow strong market trends using RSI and MACD indicators from Binance data.',
    riskLevel: 'medium',
    dailyReturn: '2-8%',
    winRate: '65%',
    isActive: false,
    icon: TrendingUp,
    pair: 'SOLUSDT',
    investment: '250',
    stopLoss: '10',
  },
  {
    id: 'arbitrage',
    name: 'Arbitrage Bot',
    description: 'Exploit price differences across trading pairs on Binance for low-risk profit.',
    riskLevel: 'low',
    dailyReturn: '0.3-1%',
    winRate: '92%',
    isActive: false,
    icon: ArrowUpDown,
    pair: 'BNBUSDT',
    investment: '1000',
    stopLoss: '3',
  },
  {
    id: 'scalping',
    name: 'Scalping Bot',
    description: 'High-frequency trades on small price movements using Binance WebSocket feeds.',
    riskLevel: 'high',
    dailyReturn: '3-15%',
    winRate: '58%',
    isActive: false,
    icon: Zap,
    pair: 'BTCUSDT',
    investment: '2000',
    stopLoss: '5',
  },
];

export function TradingBotPage({ onToast }: TradingBotPageProps) {
  const { user } = useAuth();
  const [bots, setBots] = useState<BotStrategy[]>(defaultStrategies);
  const [selectedBot, setSelectedBot] = useState<string | null>(null);
  const [recentTrades, setRecentTrades] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activatingBot, setActivatingBot] = useState<string | null>(null);

  useEffect(() => {
    loadBotData();
  }, [user]);

  const loadBotData = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (wallet) {
        const { data: trades } = await supabase
          .from('transactions')
          .select('*')
          .eq('wallet_id', wallet.id)
          .eq('type', 'trade')
          .order('created_at', { ascending: false })
          .limit(10);

        if (trades && trades.length > 0) {
          setRecentTrades(trades.map(t => {
            const metadata = t.metadata as Record<string, unknown> | null;
            return {
              pair: `${t.token}/USDT`,
              type: metadata?.side || 'buy',
              amount: `${t.amount} ${t.token}`,
              profit: typeof metadata?.profit === 'number' 
                ? `${metadata.profit >= 0 ? '+' : ''}$${Math.abs(metadata.profit).toFixed(2)}` 
                : '$0.00',
              time: new Date(t.created_at).toLocaleString(),
              strategy: metadata?.strategy || 'manual',
            };
          }));
        }
      }
    } catch (error) {
      console.error('Failed to load bot data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleBot = async (botId: string) => {
    const bot = bots.find(b => b.id === botId);
    if (!bot) return;
    
    if (!user) {
      onToast('Please log in to use trading bots', 'error');
      return;
    }

    setActivatingBot(botId);
    
    try {
      if (bot.isActive) {
        // Deactivate
        setBots(prev => prev.map(b => b.id === botId ? { ...b, isActive: false } : b));
        onToast(`${bot.name} stopped`, 'success');
      } else {
        // Activate - test connection to Binance
        const { data, error } = await supabase.functions.invoke('binance-market-data', {
          body: { action: 'price', symbol: bot.pair },
        });

        if (error) {
          onToast('Failed to connect to Binance. Check API keys.', 'error');
          return;
        }

        setBots(prev => prev.map(b => b.id === botId ? { ...b, isActive: true } : b));
        onToast(`${bot.name} activated on ${bot.pair}`, 'success');
      }
    } catch (err) {
      onToast('Bot activation failed', 'error');
    } finally {
      setActivatingBot(null);
    }
  };

  const executeDCA = async (bot: BotStrategy) => {
    try {
      const { data, error } = await supabase.functions.invoke('binance-trading-bot', {
        body: {
          action: 'dca_execute',
          symbol: bot.pair,
          quantity: bot.investment,
          userId: user?.id,
        },
      });

      if (error) {
        onToast('DCA execution failed', 'error');
      } else {
        onToast(`DCA: Bought $${bot.investment} of ${bot.pair}`, 'success');
        loadBotData();
      }
    } catch (err) {
      onToast('DCA execution failed', 'error');
    }
  };

  const activeBots = bots.filter(b => b.isActive).length;

  return (
    <div className="min-h-screen pb-20 bg-background">
      <TopBar title="Trading Bot" showBack />

      <div className="px-4 py-4 space-y-4 max-w-lg mx-auto">
        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-3"
        >
          <div className="bg-card rounded-2xl p-4 border border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <Bot className="w-4 h-4 text-accent" />
              <span className="text-xs text-muted-foreground">Active</span>
            </div>
            <p className="text-2xl font-bold">{activeBots}</p>
          </div>
          <div className="bg-card rounded-2xl p-4 border border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Trades</span>
            </div>
            <p className="text-2xl font-bold">{recentTrades.length}</p>
          </div>
          <div className="bg-card rounded-2xl p-4 border border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-success" />
              <span className="text-xs text-muted-foreground">API</span>
            </div>
            <p className="text-sm font-bold text-success">Binance</p>
          </div>
        </motion.div>

        {/* Warning Banner */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-warning/10 border border-warning/20 rounded-2xl p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-warning text-sm">Trading Risk Warning</p>
            <p className="text-xs text-muted-foreground">
              Automated trading carries risks. Bots use your Binance API keys to execute real trades. Past performance doesn't guarantee future results.
            </p>
          </div>
        </motion.div>

        {/* Bot Strategies */}
        <section>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-accent" />
            Binance Trading Strategies
          </h3>

          <div className="space-y-3">
            {bots.map((bot, index) => {
              const BotIcon = bot.icon;
              return (
                <motion.div
                  key={bot.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                  className={cn(
                    "bg-card rounded-2xl p-4 border transition-all",
                    bot.isActive ? "border-accent/50 bg-accent/5" : "border-border/50"
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center",
                        bot.isActive ? "bg-accent/20" : "bg-muted"
                      )}>
                        <BotIcon className={cn(
                          "w-5 h-5",
                          bot.isActive ? "text-accent" : "text-muted-foreground"
                        )} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{bot.name}</p>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-mono">
                            {bot.pair}
                          </span>
                        </div>
                        <div className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium mt-1",
                          bot.riskLevel === 'low' && "bg-success/10 text-success",
                          bot.riskLevel === 'medium' && "bg-warning/10 text-warning",
                          bot.riskLevel === 'high' && "bg-destructive/10 text-destructive"
                        )}>
                          {bot.riskLevel.toUpperCase()} RISK
                        </div>
                      </div>
                    </div>
                    {activatingBot === bot.id ? (
                      <Loader2 className="w-5 h-5 animate-spin text-accent" />
                    ) : (
                      <Switch
                        checked={bot.isActive}
                        onCheckedChange={() => toggleBot(bot.id)}
                      />
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground mb-3">
                    {bot.description}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Daily Return</p>
                        <p className="text-sm font-medium text-accent">{bot.dailyReturn}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Win Rate</p>
                        <p className="text-sm font-medium">{bot.winRate}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                      onClick={() => setSelectedBot(bot.id === selectedBot ? null : bot.id)}
                    >
                      <Settings className="w-4 h-4 mr-1" />
                      Configure
                    </Button>
                  </div>

                  <AnimatePresence>
                    {selectedBot === bot.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-4 pt-4 border-t border-border/50"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="text-xs text-muted-foreground">Trading Pair</label>
                            <select 
                              className="w-full mt-1 bg-secondary rounded-lg px-3 py-2 text-sm border border-border/50"
                              value={bot.pair}
                              onChange={(e) => setBots(prev => prev.map(b => b.id === bot.id ? { ...b, pair: e.target.value } : b))}
                            >
                              <option value="BTCUSDT">BTC/USDT</option>
                              <option value="ETHUSDT">ETH/USDT</option>
                              <option value="SOLUSDT">SOL/USDT</option>
                              <option value="BNBUSDT">BNB/USDT</option>
                              <option value="XRPUSDT">XRP/USDT</option>
                              <option value="ADAUSDT">ADA/USDT</option>
                              <option value="DOGEUSDT">DOGE/USDT</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Investment Amount (USDT)</label>
                            <input
                              type="text"
                              value={bot.investment}
                              onChange={(e) => setBots(prev => prev.map(b => b.id === bot.id ? { ...b, investment: e.target.value } : b))}
                              className="w-full mt-1 bg-secondary rounded-lg px-3 py-2 text-sm border border-border/50"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Stop Loss (%)</label>
                            <input
                              type="number"
                              value={bot.stopLoss}
                              onChange={(e) => setBots(prev => prev.map(b => b.id === bot.id ? { ...b, stopLoss: e.target.value } : b))}
                              className="w-full mt-1 bg-secondary rounded-lg px-3 py-2 text-sm border border-border/50"
                            />
                          </div>
                          {bot.isActive && bot.id === 'dca' && (
                            <Button 
                              className="w-full btn-accent rounded-xl"
                              onClick={() => executeDCA(bot)}
                            >
                              <Play className="w-4 h-4 mr-2" />
                              Execute DCA Now
                            </Button>
                          )}
                          <Button className="w-full rounded-xl" variant="secondary">
                            Save Configuration
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Recent Bot Trades */}
        <section>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-accent" />
            Recent Trades
          </h3>

          <div className="bg-card rounded-2xl border border-border/50 divide-y divide-border/30">
            {isLoading ? (
              <div className="p-8 text-center">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Loading trades...</p>
              </div>
            ) : recentTrades.length === 0 ? (
              <div className="p-8 text-center">
                <Activity className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No bot trades yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Activate a strategy to start trading</p>
              </div>
            ) : (
              recentTrades.map((trade, index) => (
                <div key={index} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center",
                      trade.type === 'buy' || trade.type === 'BUY' ? "bg-success/10" : "bg-destructive/10"
                    )}>
                      {trade.type === 'buy' || trade.type === 'BUY'
                        ? <TrendingUp className="w-4 h-4 text-success" />
                        : <TrendingDown className="w-4 h-4 text-destructive" />
                      }
                    </div>
                    <div>
                      <p className="text-sm font-medium">{trade.pair}</p>
                      <p className="text-xs text-muted-foreground">{trade.amount}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      "text-sm font-medium",
                      trade.profit.startsWith('+') ? "text-success" : "text-destructive"
                    )}>
                      {trade.profit}
                    </p>
                    <p className="text-xs text-muted-foreground">{trade.time}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Security Note */}
        <div className="bg-accent/5 rounded-2xl p-4 flex items-start gap-3">
          <Shield className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-sm">Binance API Integration</p>
            <p className="text-xs text-muted-foreground">
              All bot operations use your configured Binance API keys with secure server-side execution. 
              Your keys are encrypted and never exposed to the client.
            </p>
          </div>
        </div>
      </div>

      <SecondaryNav />
    </div>
  );
}
