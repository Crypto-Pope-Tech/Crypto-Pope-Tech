import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  ChevronDown, 
  ChevronUp, 
  MessageCircle, 
  Book, 
  Shield, 
  CreditCard,
  HelpCircle,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const faqCategories = [
  {
    id: 'getting-started',
    icon: Book,
    title: 'Getting Started',
    faqs: [
      {
        question: 'How do I create an account?',
        answer: 'To create an account, tap "Sign Up" on the welcome screen. Enter your email, create a strong password, and verify your email address. You can start trading immediately after verification.',
      },
      {
        question: 'What documents do I need for verification?',
        answer: 'For basic verification, you\'ll need a government-issued ID (passport, driver\'s license, or national ID). For higher limits, proof of address may be required.',
      },
      {
        question: 'How long does verification take?',
        answer: 'Basic verification is usually instant. Full KYC verification typically takes 1-24 hours depending on the volume of requests.',
      },
    ],
  },
  {
    id: 'trading',
    icon: CreditCard,
    title: 'Trading & Orders',
    faqs: [
      {
        question: 'What are the trading fees?',
        answer: 'We charge a flat 0.5% trading fee on all transactions. There are no hidden fees. You\'ll always see the exact amount before confirming any trade.',
      },
      {
        question: 'What\'s the difference between market and limit orders?',
        answer: 'Market orders execute immediately at the current price. Limit orders let you set a specific price - your order executes when the market reaches that price.',
      },
      {
        question: 'Is there a minimum trade amount?',
        answer: 'The minimum trade amount is $1 USD or equivalent in cryptocurrency. This makes it easy to start small and learn.',
      },
    ],
  },
  {
    id: 'deposits',
    icon: CreditCard,
    title: 'Deposits & Withdrawals',
    faqs: [
      {
        question: 'How do I deposit funds?',
        answer: 'You can deposit via bank transfer, card payment, or by sending cryptocurrency directly to your wallet address. Go to Wallet > Deposit to see all options.',
      },
      {
        question: 'How long do withdrawals take?',
        answer: 'Crypto withdrawals are processed within minutes. Bank withdrawals typically take 1-3 business days depending on your bank.',
      },
      {
        question: 'What currencies are supported for withdrawal?',
        answer: 'We support USD, NGN (Nigerian Naira), GHS (Ghanaian Cedi), XOF and XAF (CFA Franc). More currencies coming soon!',
      },
    ],
  },
  {
    id: 'security',
    icon: Shield,
    title: 'Security',
    faqs: [
      {
        question: 'How is my account secured?',
        answer: 'We use 256-bit encryption, two-factor authentication (2FA), biometric login, and store 95% of funds in cold storage. Your security is our top priority.',
      },
      {
        question: 'What should I do if I suspect unauthorized access?',
        answer: 'Immediately change your password, enable 2FA if not already active, and contact our support team. We can temporarily freeze your account while investigating.',
      },
      {
        question: 'Are my funds insured?',
        answer: 'Yes, digital assets held with us are covered by our insurance policy against theft and security breaches.',
      },
    ],
  },
];

export function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>('getting-started');
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  
  const filteredCategories = faqCategories.map(category => ({
    ...category,
    faqs: category.faqs.filter(faq =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter(category => category.faqs.length > 0);
  
  return (
    <div className="min-h-screen bg-background pb-20">
      <TopBar title="Help & Support" showBack />
      
      <div className="px-4 py-4 space-y-5 max-w-lg mx-auto">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search help articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 pl-12 rounded-xl bg-secondary border-border/50"
          />
        </div>
        
        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/app/assistant">
            <motion.div
              whileTap={{ scale: 0.98 }}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-accent/5 border border-accent/10"
            >
              <MessageCircle className="w-6 h-6 text-accent" />
              <span className="font-medium text-sm">Chat with AI</span>
              <span className="text-xs text-muted-foreground">Get instant help</span>
            </motion.div>
          </Link>
          
          <motion.button
            whileTap={{ scale: 0.98 }}
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border/50"
          >
            <Mail className="w-6 h-6 text-muted-foreground" />
            <span className="font-medium text-sm">Email Us</span>
            <span className="text-xs text-muted-foreground">support@app.com</span>
          </motion.button>
        </div>
        
        {/* FAQ Categories */}
        <div className="space-y-3">
          <h3 className="font-semibold">Frequently Asked Questions</h3>
          
          {filteredCategories.length === 0 ? (
            <div className="text-center py-8">
              <HelpCircle className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">No results found for "{searchQuery}"</p>
            </div>
          ) : (
            filteredCategories.map((category) => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-xl border border-border/50 overflow-hidden"
              >
                <button
                  onClick={() => setExpandedCategory(
                    expandedCategory === category.id ? null : category.id
                  )}
                  className="w-full flex items-center justify-between p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                      <category.icon className="w-5 h-5 text-foreground" />
                    </div>
                    <span className="font-semibold">{category.title}</span>
                  </div>
                  {expandedCategory === category.id ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
                
                <AnimatePresence>
                  {expandedCategory === category.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 space-y-2">
                        {category.faqs.map((faq, index) => (
                          <div
                            key={index}
                            className="bg-secondary rounded-xl overflow-hidden"
                          >
                            <button
                              onClick={() => setExpandedFaq(
                                expandedFaq === `${category.id}-${index}` 
                                  ? null 
                                  : `${category.id}-${index}`
                              )}
                              className="w-full flex items-center justify-between p-3 text-left"
                            >
                              <span className="font-medium text-sm pr-4">{faq.question}</span>
                              {expandedFaq === `${category.id}-${index}` ? (
                                <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              )}
                            </button>
                            
                            <AnimatePresence>
                              {expandedFaq === `${category.id}-${index}` && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden"
                                >
                                  <p className="px-3 pb-3 text-sm text-muted-foreground leading-relaxed">
                                    {faq.answer}
                                  </p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))
          )}
        </div>
        
        {/* Footer Links */}
        <div className="space-y-3 pt-2">
          <h3 className="font-semibold">Legal</h3>
          <div className="space-y-2">
            <button className="w-full flex items-center justify-between p-3 rounded-xl bg-card border border-border/50">
              <span>Terms of Service</span>
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            </button>
            <button className="w-full flex items-center justify-between p-3 rounded-xl bg-card border border-border/50">
              <span>Privacy Policy</span>
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>
        
        {/* Version */}
        <div className="text-center pt-4 pb-2">
          <p className="text-xs text-muted-foreground">Version 1.0.0</p>
        </div>
      </div>
      
      <SecondaryNav />
    </div>
  );
}
