import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Shield, TrendingUp, Users, Sparkles, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OnboardingPageProps {
  onComplete: () => void;
}

const slides = [
  {
    id: 1,
    title: 'Welcome to Crypto Pope',
    subtitle: 'Your gateway to smart crypto investing',
    description: 'Buy, sell, and manage your crypto portfolio with confidence. Join thousands of traders worldwide.',
    icon: Sparkles,
    gradient: 'from-accent to-emerald-400',
  },
  {
    id: 2,
    title: 'Trade with Confidence',
    subtitle: 'Simple, secure, and lightning fast',
    features: [
      { icon: TrendingUp, text: 'Buy & sell crypto instantly' },
      { icon: Shield, text: 'Bank-level security & encryption' },
      { icon: Users, text: 'Learn from top traders' },
    ],
    gradient: 'from-emerald-500 to-green-600',
  },
  {
    id: 3,
    title: 'Ready to Begin?',
    subtitle: 'Start your crypto journey today',
    description: 'Your funds are protected with industry-leading security. Earn up to 50% daily on your holdings.',
    icon: Shield,
    gradient: 'from-success to-accent',
  },
];

export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
    }
  };
  
  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };
  
  const slide = slides[currentSlide];
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 pt-safe">
        {currentSlide > 0 ? (
          <button
            onClick={prevSlide}
            className="p-2 rounded-xl hover:bg-secondary transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-9" />
        )}
        
        <button
          onClick={onComplete}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-sm text-center"
          >
            {/* Icon/Illustration */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="mb-8"
            >
              <div className={`w-32 h-32 mx-auto rounded-3xl bg-gradient-to-br ${slide.gradient} flex items-center justify-center shadow-elevated glow-pulse`}>
                {slide.icon && <slide.icon className="w-16 h-16 text-white" />}
              </div>
            </motion.div>
            
            {/* Title */}
            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="text-3xl font-bold mb-2"
            >
              {slide.title}
            </motion.h1>
            
            {/* Subtitle */}
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-accent mb-4"
            >
              {slide.subtitle}
            </motion.p>
            
            {/* Description or Features */}
            {slide.description && (
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="text-muted-foreground leading-relaxed"
              >
                {slide.description}
              </motion.p>
            )}
            
            {slide.features && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="space-y-4 mt-6"
              >
                {slide.features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-card/50 border border-border/50"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent/20 to-accent/10 flex items-center justify-center">
                      <feature.icon className="w-6 h-6 text-accent" />
                    </div>
                    <span className="font-medium">{feature.text}</span>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      
      {/* Footer */}
      <div className="px-6 pb-8 pb-safe space-y-4">
        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentSlide
                  ? 'w-8 bg-accent'
                  : 'w-2 bg-muted hover:bg-muted-foreground'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
        
        {/* Action buttons */}
        {currentSlide < slides.length - 1 ? (
          <Button
            onClick={nextSlide}
            className="w-full h-14 rounded-2xl text-lg font-semibold btn-accent"
          >
            Continue
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        ) : (
          <div className="space-y-3">
            <Button
              onClick={onComplete}
              className="w-full h-14 rounded-2xl text-lg font-semibold btn-accent"
            >
              Create Account
            </Button>
            <Button
              variant="outline"
              onClick={onComplete}
              className="w-full h-14 rounded-2xl text-lg font-semibold"
            >
              I Already Have an Account
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
