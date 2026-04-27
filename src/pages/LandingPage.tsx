import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, Bot, Check, Download, Gift, Lock, Menu, Shield, Smartphone, Users, Wallet, X, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CryptoIcon } from '@/components/CryptoIcon';
import { PriceChart } from '@/components/PriceChart';

const features = [
  { icon: Wallet, title: 'Secure Wallet', description: 'Deposit, withdraw, transfer, and track assets from one mobile-first dashboard.' },
  { icon: BarChart3, title: 'Live Markets', description: 'Real-time token prices, watchlists, and clean market charts without clutter.' },
  { icon: Gift, title: 'Spot Earn', description: 'Activate eligible holdings for daily earn inside a dedicated vault experience.' },
  { icon: Users, title: 'Copy Trading', description: 'Discover traders, follow their performance, and copy strategies in a few taps.' },
  { icon: Bot, title: 'AI Assistant', description: 'Ask market questions and get structured guidance inside the app.' },
  { icon: Shield, title: 'Security Layer', description: 'KYC, transaction PIN, and two-factor authentication flows protect key actions.' },
];

const stats = [
  { value: '24/7', label: 'Market refresh' },
  { value: '2FA', label: 'Login security' },
  { value: 'KYC', label: 'Withdrawal checks' },
  { value: 'Live', label: 'Token pricing' },
];

const sampleSeries = [70320, 70110, 70680, 70490, 71240, 71030, 71880, 71620, 72140, 71990, 72460, 72840];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background bg-atmosphere bg-grid text-foreground">
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-border/50 bg-background/82 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="Crypto Pope home">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/60 bg-secondary shadow-card">
              <span className="font-display text-lg font-bold">CP</span>
            </div>
            <span className="font-display text-xl font-semibold">Crypto Pope</span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground">Features</a>
            <a href="#security" className="text-sm font-medium text-muted-foreground hover:text-foreground">Security</a>
            <a href="#app" className="text-sm font-medium text-muted-foreground hover:text-foreground">App</a>
            <Button asChild>
              <Link to="/auth/signup"><Download className="h-5 w-5" /> Get Started</Link>
            </Button>
          </div>

          <button className="rounded-xl p-2 text-muted-foreground md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle menu">
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="border-t border-border/40 bg-background/96 px-4 py-4 md:hidden">
            <div className="space-y-2">
              {['Features', 'Security', 'App'].map((item) => <a key={item} href={`#${item.toLowerCase()}`} className="block rounded-xl px-3 py-3 text-sm font-medium text-muted-foreground">{item}</a>)}
              <Button asChild className="mt-2 w-full"><Link to="/auth/signup">Get Started</Link></Button>
            </div>
          </motion.div>
        )}
      </nav>

      <main>
        <section id="app" className="relative px-4 pb-12 pt-24 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:min-h-[82vh] lg:grid-cols-[0.95fr_1.05fr]">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/60 bg-secondary/70 px-4 py-2 text-sm font-semibold text-muted-foreground">
                <Smartphone className="h-4 w-4" /> Mobile crypto command center
              </div>
              <h1 className="font-display text-5xl font-semibold leading-none text-foreground sm:text-6xl lg:text-7xl">Crypto Pope</h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">A premium mobile-first wallet for live prices, clean charts, copy trading, earn vaults, and secure account controls.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="rounded-2xl"><Link to="/auth/signup">Open Account <ArrowRight className="h-5 w-5" /></Link></Button>
                <Button asChild variant="outline" size="lg" className="rounded-2xl"><Link to="/auth/login">Log In</Link></Button>
              </div>
              <div className="mt-7 flex flex-wrap gap-3 text-sm text-muted-foreground">
                {['Live market data', 'No gold palette', 'White / grey premium UI'].map((item) => <span key={item} className="chip chip-neutral"><Check className="h-3 w-3" />{item}</span>)}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="relative mx-auto w-full max-w-[430px]">
              <div className="premium-panel rounded-[36px] p-3 shadow-elevated">
                <div className="rounded-[28px] border border-border/50 bg-background p-4">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <p className="section-label">Total Portfolio</p>
                      <p className="mt-1 font-display text-4xl font-semibold tabular-nums">$70,064.00</p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary"><Lock className="h-5 w-5" /></div>
                  </div>
                  <div className="mb-4 grid grid-cols-4 gap-2">
                    {['BTC', 'ETH', 'SOL', 'USDT'].map((symbol) => <div key={symbol} className="rounded-2xl border border-border/45 bg-secondary/55 p-2 text-center"><CryptoIcon symbol={symbol} size="sm" className="mx-auto" /><p className="mt-1 text-[10px] font-semibold">{symbol}</p></div>)}
                  </div>
                  <PriceChart symbol="BTC" name="Bitcoin" price={70064} change24h={1.82} data={sampleSeries} />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map((stat) => <div key={stat.label} className="premium-panel rounded-2xl p-5 text-center"><p className="font-display text-3xl font-semibold">{stat.value}</p><p className="mt-1 text-sm text-muted-foreground">{stat.label}</p></div>)}
          </div>
        </section>

        <section id="features" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 max-w-2xl"><p className="section-label">Features</p><h2 className="mt-3 font-display text-4xl font-semibold">Built like a premium mobile app</h2></div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => <div key={feature.title} className="premium-panel rounded-2xl p-6"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary"><feature.icon className="h-6 w-6" /></div><h3 className="font-display text-xl font-semibold">{feature.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}</p></div>)}
            </div>
          </div>
        </section>

        <section id="security" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-2">
            <div className="premium-panel rounded-[28px] p-8"><Shield className="mb-5 h-10 w-10" /><h2 className="font-display text-3xl font-semibold">Security-first account flow</h2><p className="mt-3 text-muted-foreground">Two-factor authentication, KYC verification, and protected withdrawals keep important actions guarded.</p></div>
            <div className="premium-panel rounded-[28px] p-8"><Zap className="mb-5 h-10 w-10" /><h2 className="font-display text-3xl font-semibold">Fast daily use</h2><p className="mt-3 text-muted-foreground">Cached token logos, throttled market requests, and cleaner sections reduce visual noise and keep the app responsive.</p></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/50 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-sm text-muted-foreground sm:flex-row"><span>© 2026 Crypto Pope.</span><span>Soundzy World Global crypto platform.</span></div>
      </footer>
    </div>
  );
}
