import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, TrendingUp, Users, Wallet, Zap, 
  ArrowRight, Check, Star, Globe, Lock,
  Smartphone, Menu, X, Bot, Percent, Clock,
  Download, Apple, PlayCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import heroImage from '@/assets/hero-crypto-app.png';

const features = [
  { icon: Wallet, title: 'Secure Wallet', description: 'Bank-grade security with multi-signature protection for your crypto assets.' },
  { icon: TrendingUp, title: 'Live Trading', description: 'Real-time Binance-powered trading with advanced charts and order books.' },
  { icon: Zap, title: 'Instant Transfers', description: 'Send and receive crypto instantly with minimal fees worldwide.' },
  { icon: Percent, title: 'Earn Daily Rewards', description: 'Hold your crypto and earn up to 50% daily rewards on your portfolio.' },
  { icon: Users, title: 'Copy Trading', description: 'Follow and copy trades from successful traders automatically.' },
  { icon: Bot, title: 'AI Trading Bot', description: 'Automated DCA, Grid, and Momentum strategies powered by Binance API.' },
];

const stats = [
  { value: '100K+', label: 'Active Users' },
  { value: '$50M+', label: 'Trading Volume' },
  { value: '99.9%', label: 'Uptime' },
  { value: '150+', label: 'Countries' },
];

const testimonials = [
  { name: 'Michael Chen', role: 'Crypto Investor', content: 'Crypto Pope has transformed my trading experience. The daily yields are incredible!', avatar: 'MC' },
  { name: 'Sarah Johnson', role: 'Day Trader', content: 'Best platform for crypto trading. The copy trading feature helped me 3x my portfolio.', avatar: 'SJ' },
  { name: 'David Okonkwo', role: 'HODLer', content: 'The security features give me peace of mind. My crypto is always safe here.', avatar: 'DO' },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-2xl bg-[#0a0a0f]/70 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <span className="text-white font-black text-lg">CP</span>
              </div>
              <span className="font-bold text-xl tracking-tight">Crypto Pope</span>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-8">
              <span className="text-white/50 text-sm cursor-default">Features</span>
              <span className="text-white/50 text-sm cursor-default">How it Works</span>
              <span className="text-white/50 text-sm cursor-default">Testimonials</span>
              <Button 
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white border-0 rounded-xl shadow-lg shadow-emerald-500/25 cursor-default"
              >
                <Download className="w-4 h-4 mr-2" />
                Download App
              </Button>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 text-white/70"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="md:hidden bg-[#0a0a0f]/98 backdrop-blur-2xl border-b border-white/5"
          >
            <div className="px-4 py-4 space-y-3">
              <span className="block py-2 text-white/50 text-sm cursor-default">Features</span>
              <span className="block py-2 text-white/50 text-sm cursor-default">How it Works</span>
              <span className="block py-2 text-white/50 text-sm cursor-default">Testimonials</span>
              <Button className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl border-0 cursor-default">
                <Download className="w-4 h-4 mr-2" />
                Download App
              </Button>
            </div>
          </motion.div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="pt-28 pb-20 px-4 relative min-h-[90vh] flex items-center">
        {/* Space-themed background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] rounded-full opacity-30"
            style={{ background: 'radial-gradient(ellipse, rgba(16, 185, 129, 0.4) 0%, rgba(20, 184, 166, 0.15) 40%, transparent 70%)' }}
          />
          <div className="absolute top-1/3 right-0 w-[500px] h-[500px] rounded-full opacity-20"
            style={{ background: 'radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 60%)' }}
          />
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-[2px] h-[2px] bg-white/30 rounded-full"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animation: `pulse-glow ${2 + Math.random() * 3}s ease-in-out infinite`,
              }}
            />
          ))}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }} />
        </div>
        
        <div className="max-w-7xl mx-auto relative w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left side - Text content */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-8"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-medium text-emerald-400">Available on iOS & Android</span>
              </motion.div>

              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black mb-8 leading-[1.05] tracking-tight">
                Your crypto
                <br />
                <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">
                  empire starts
                </span>
                <br />
                here.
              </h1>

              <p className="text-lg text-white/50 mb-10 max-w-lg leading-relaxed">
                The #1 crypto trading app. Real-time charts, AI-powered bots, 
                and copy trading — all in one premium mobile experience.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white h-14 px-8 text-lg rounded-2xl border-0 shadow-xl shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all cursor-default"
                >
                  <Download className="w-5 h-5 mr-2" />
                  Download App
                </Button>
              </div>

              {/* App Store badges */}
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] cursor-default select-none">
                  <Apple className="w-6 h-6 text-white" />
                  <div className="text-left">
                    <p className="text-[10px] text-white/40 leading-tight">Download on the</p>
                    <p className="text-sm font-semibold text-white leading-tight">App Store</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.05] border border-white/[0.08] cursor-default select-none">
                  <PlayCircle className="w-6 h-6 text-white" />
                  <div className="text-left">
                    <p className="text-[10px] text-white/40 leading-tight">Get it on</p>
                    <p className="text-sm font-semibold text-white leading-tight">Google Play</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 text-sm text-white/40">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Free to download</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>No minimum deposit</span>
                </div>
              </div>
            </motion.div>

            {/* Right side - Hero Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="relative hidden lg:flex justify-center"
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-40"
                style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%)' }}
              />
              
              <div className="relative float-animation">
                <img 
                  src={heroImage} 
                  alt="Crypto Pope mobile app showing portfolio dashboard with real-time trading data"
                  className="w-full max-w-[560px] rounded-3xl shadow-2xl shadow-emerald-500/10"
                  loading="eager"
                />
                
                {/* Floating badge - Security */}
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1 }}
                  className="absolute top-16 -left-16 backdrop-blur-2xl bg-white/[0.06] border border-white/[0.08] rounded-2xl px-4 py-3 flex items-center gap-3 shadow-xl"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                    <Shield className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Bank-level security</p>
                    <p className="text-[10px] text-white/40">256-bit encryption</p>
                  </div>
                </motion.div>

                {/* Floating badge - Live */}
                <motion.div
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1.2 }}
                  className="absolute bottom-28 -right-16 backdrop-blur-2xl bg-white/[0.06] border border-white/[0.08] rounded-2xl px-4 py-3 flex items-center gap-3 shadow-xl"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-500/15 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Real-time trading</p>
                    <p className="text-[10px] text-white/40">Binance-powered</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-20"
          >
            {stats.map((stat, index) => (
              <div
                key={index}
                className="relative group backdrop-blur-xl bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 text-center hover:bg-white/[0.06] transition-all duration-300"
              >
                <p className="text-3xl font-black bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">{stat.value}</p>
                <p className="text-sm text-white/40 mt-1">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/[0.02] to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              Everything to <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Succeed</span>
            </h2>
            <p className="text-lg text-white/40 max-w-2xl mx-auto">
              Powerful features designed to help you trade smarter and grow your wealth.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group backdrop-blur-xl bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 hover:bg-white/[0.06] hover:border-emerald-500/20 transition-all duration-500"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/10 flex items-center justify-center mb-4 group-hover:from-emerald-500/20 group-hover:to-teal-500/20 transition-all">
                  <feature.icon className="w-6 h-6 text-emerald-400" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-white">{feature.title}</h3>
                <p className="text-white/40 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Earn Section */}
      <section className="py-24 px-4 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full opacity-20"
            style={{ background: 'radial-gradient(ellipse, rgba(16, 185, 129, 0.3) 0%, transparent 70%)' }}
          />
        </div>
        
        <div className="max-w-7xl mx-auto relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              Earn While You <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">HODL</span>
            </h2>
            <p className="text-lg text-white/40 max-w-2xl mx-auto">
              Hold your crypto in our Spot Earn vault and earn up to 50% daily rewards.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Percent, value: '50%', label: 'Daily Yield Rate' },
              { icon: Clock, value: '24/7', label: 'Automatic Compounding' },
              { icon: Shield, value: '100%', label: 'Secure & Insured' },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="backdrop-blur-xl bg-white/[0.03] border border-white/[0.06] rounded-2xl p-8 text-center hover:bg-white/[0.06] transition-all"
              >
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                  <item.icon className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="text-4xl font-black bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent mb-2">{item.value}</h3>
                <p className="text-white/40">{item.label}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-sm text-white/30 mb-4">
              Yield is split 50/50: 25% to you, 25% supports platform development
            </p>
            <Button
              size="lg"
              className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl border-0 shadow-lg shadow-emerald-500/25 cursor-default"
            >
              Download & Start Earning
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              Get Started in <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">3 Steps</span>
            </h2>
            <p className="text-lg text-white/40 max-w-2xl mx-auto">
              Download the app and start your crypto journey in minutes.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Download the App', description: 'Install Crypto Pope on your phone — available on iOS, Android, or install directly from your browser.' },
              { step: '02', title: 'Fund Your Wallet', description: 'Deposit crypto using multiple payment methods via our secure NowPayments gateway.' },
              { step: '03', title: 'Start Earning', description: 'Trade, hold, and earn up to 50% daily on your assets with real-time market data.' },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/25">
                  <span className="text-white font-black text-xl">{item.step}</span>
                </div>
                <h3 className="text-xl font-bold mb-3 text-white">{item.title}</h3>
                <p className="text-white/40 leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-5xl font-black mb-4">
              Loved <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Worldwide</span>
            </h2>
            <p className="text-lg text-white/40 max-w-2xl mx-auto">
              See what our community has to say about Crypto Pope.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="backdrop-blur-xl bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-white/60 mb-6 leading-relaxed">"{testimonial.content}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/10 flex items-center justify-center">
                    <span className="text-sm font-bold text-emerald-400">{testimonial.avatar}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-white">{testimonial.name}</p>
                    <p className="text-sm text-white/30">{testimonial.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative backdrop-blur-2xl bg-white/[0.03] border border-white/[0.06] rounded-3xl p-8 sm:p-16 text-center overflow-hidden"
          >
            <div className="absolute inset-0 pointer-events-none opacity-30"
              style={{ background: 'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.2) 0%, transparent 60%)' }}
            />
            
            <h2 className="text-4xl sm:text-5xl font-black mb-6 relative">
              Ready to Start Your <br />
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Crypto Empire?</span>
            </h2>
            <p className="text-lg text-white/40 mb-10 max-w-2xl mx-auto relative">
              Join thousands of traders earning with Crypto Pope.
              Download the app and start trading today.
            </p>
            <div className="flex justify-center relative">
              <Button
                size="lg"
                className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white h-14 px-10 text-lg rounded-2xl border-0 shadow-xl shadow-emerald-500/25 cursor-default"
              >
                <Download className="w-5 h-5 mr-2" />
                Download App
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-white/[0.04]">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
                  <span className="text-white font-black text-lg">CP</span>
                </div>
                <span className="font-bold text-xl">Crypto Pope</span>
              </div>
              <p className="text-white/30 text-sm leading-relaxed">
                The most trusted crypto trading app. Trade, earn, and grow your portfolio from anywhere.
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-4 text-white">Product</h4>
              <ul className="space-y-2 text-sm text-white/30">
                <li><span className="cursor-default">Features</span></li>
                <li><span className="cursor-default">Security</span></li>
                <li><span className="cursor-default">API</span></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4 text-white">Company</h4>
              <ul className="space-y-2 text-sm text-white/30">
                <li><span className="cursor-default">About Us</span></li>
                <li><span className="cursor-default">Contact</span></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4 text-white">Legal</h4>
              <ul className="space-y-2 text-sm text-white/30">
                <li><span className="cursor-default">Terms of Service</span></li>
                <li><span className="cursor-default">Privacy Policy</span></li>
                <li><span className="cursor-default">Risk Disclosure</span></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/[0.04] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-white/30">
              © 2026 Crypto Pope. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <span className="text-white/30 cursor-default">
                <Globe className="w-5 h-5" />
              </span>
              <span className="text-white/30 cursor-default">
                <Lock className="w-5 h-5" />
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
