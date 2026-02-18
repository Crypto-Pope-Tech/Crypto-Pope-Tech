import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Loader2, User, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

interface SignupPageProps {
  onNavigate: (page: string) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function SignupPage({ onNavigate, onToast }: SignupPageProps) {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const passwordRequirements = [
    { label: 'At least 6 characters', met: password.length >= 6 },
    { label: 'Contains uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'Contains lowercase letter', met: /[a-z]/.test(password) },
    { label: 'Contains number', met: /\d/.test(password) },
  ];
  
  const passwordStrength = passwordRequirements.filter(r => r.met).length;
  
  const validateEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!name.trim()) {
      newErrors.name = 'Full name is required';
    }
    
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    if (!acceptTerms) {
      newErrors.terms = 'You must accept the terms and conditions';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setIsLoading(true);
    setErrors({});
    
    const { error } = await signUp(email, password, name);
    
    setIsLoading(false);
    
    if (error) {
      // Handle specific error messages
      if (error.message.includes('User already registered')) {
        setErrors({ email: 'An account with this email already exists' });
      } else if (error.message.includes('Password')) {
        setErrors({ password: error.message });
      } else {
        onToast(error.message, 'error');
      }
      return;
    }
    
    // Mark as onboarded for when user confirms email and logs in
    localStorage.setItem('cryptopope_onboarded', 'true');
    
    onToast('Account created! Please check your email to confirm.', 'success');
    // Navigation will be handled by auth state change or user can log in
    onNavigate('login');
  };
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center px-4 py-4 pt-safe">
        <button
          onClick={() => onNavigate('login')}
          className="p-2 rounded-xl hover:bg-secondary transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col px-6 pb-8 pb-safe overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-3xl font-bold mb-2">Create Account</h1>
          <p className="text-muted-foreground">Start your crypto journey today</p>
        </motion.div>
        
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {/* Name */}
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium text-muted-foreground">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={cn(
                  "h-14 pl-12 rounded-2xl bg-secondary border-border/50 text-base",
                  errors.name && "border-destructive"
                )}
              />
            </div>
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>
          
          {/* Email */}
          <div className="space-y-2">
            <label htmlFor="signup-email" className="text-sm font-medium text-muted-foreground">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn(
                  "h-14 pl-12 rounded-2xl bg-secondary border-border/50 text-base",
                  errors.email && "border-destructive"
                )}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email}</p>
            )}
          </div>
          
          {/* Password */}
          <div className="space-y-2">
            <label htmlFor="signup-password" className="text-sm font-medium text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={cn(
                  "h-14 pl-12 pr-12 rounded-2xl bg-secondary border-border/50 text-base",
                  errors.password && "border-destructive"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-sm text-destructive">{errors.password}</p>
            )}
            
            {/* Password Strength */}
            {password && (
              <div className="space-y-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-colors",
                        passwordStrength >= level
                          ? passwordStrength <= 2
                            ? "bg-destructive"
                            : passwordStrength === 3
                            ? "bg-warning"
                            : "bg-success"
                          : "bg-muted"
                      )}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {passwordRequirements.map((req, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex items-center gap-1 text-xs",
                        req.met ? "text-success" : "text-muted-foreground"
                      )}
                    >
                      {req.met ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <X className="w-3 h-3" />
                      )}
                      {req.label}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Confirm Password */}
          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-sm font-medium text-muted-foreground">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="confirm-password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={cn(
                  "h-14 pl-12 rounded-2xl bg-secondary border-border/50 text-base",
                  errors.confirmPassword && "border-destructive"
                )}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-sm text-destructive">{errors.confirmPassword}</p>
            )}
          </div>
          
          {/* Referral Code (Optional) */}
          <div className="space-y-2">
            <label htmlFor="referral" className="text-sm font-medium text-muted-foreground">
              Referral Code (Optional)
            </label>
            <Input
              id="referral"
              type="text"
              placeholder="Enter referral code"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              className="h-14 rounded-2xl bg-secondary border-border/50 text-base"
            />
          </div>
          
          {/* Terms */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setAcceptTerms(!acceptTerms)}
              className="flex items-start gap-3"
            >
              <div className={cn(
                "w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center transition-colors flex-shrink-0",
                acceptTerms ? "bg-accent border-accent" : "border-muted-foreground",
                errors.terms && "border-destructive"
              )}>
                {acceptTerms && (
                  <Check className="w-3 h-3 text-white" />
                )}
              </div>
              <span className="text-sm text-muted-foreground text-left">
                I agree to the{' '}
                <span className="text-accent">Terms of Service</span> and{' '}
                <span className="text-accent">Privacy Policy</span>
              </span>
            </button>
            {errors.terms && (
              <p className="text-sm text-destructive">{errors.terms}</p>
            )}
          </div>
          
          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-14 rounded-2xl text-lg font-semibold btn-accent mt-6"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Create Account'
            )}
          </Button>
          
          {/* Login Link */}
          <div className="text-center mt-6">
            <span className="text-muted-foreground">Already have an account? </span>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="text-accent font-semibold hover:underline"
            >
              Sign In
            </button>
          </div>
        </motion.form>
        
        {/* Footer - Version */}
        <div className="mt-8 text-center">
          <p className="text-xs text-muted-foreground">Version 1.0.0</p>
        </div>
      </div>
    </div>
  );
}
