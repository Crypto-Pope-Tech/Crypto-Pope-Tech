import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Fingerprint, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface LoginPageProps {
  onNavigate: (page: string) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function LoginPage({ onNavigate, onToast }: LoginPageProps) {
  const navigate = useNavigate();
  const { signIn, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const [hasBiometricCredential, setHasBiometricCredential] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  
  // Check biometric availability and stored credentials
  useEffect(() => {
    const checkBiometric = async () => {
      if (window.PublicKeyCredential) {
        try {
          const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          setIsBiometricAvailable(available);
          
          // Check if user has stored biometric credential
          const storedCredentialId = localStorage.getItem('cryptopope_biometric_credential');
          const storedUserId = localStorage.getItem('cryptopope_biometric_user_id');
          setHasBiometricCredential(!!(storedCredentialId && storedUserId));
        } catch (e) {
          console.log('Biometric check failed:', e);
        }
      }
    };
    checkBiometric();
  }, []);
  
  // Redirect to home when user becomes authenticated
  useEffect(() => {
    if (user) {
      navigate('/app', { replace: true });
    }
  }, [user, navigate]);
  
  const validateEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: { email?: string; password?: string } = {};
    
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
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setIsLoading(true);
    setErrors({});
    
    const { error } = await signIn(email, password);
    
    setIsLoading(false);
    
    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        setErrors({ email: 'Invalid email or password' });
      } else if (error.message.includes('Email not confirmed')) {
        onToast('Please check your email and confirm your account', 'error');
      } else {
        onToast(error.message, 'error');
      }
      return;
    }
    
    localStorage.setItem('cryptopope_onboarded', 'true');
    onToast('Welcome back!', 'success');
    navigate('/app', { replace: true });
  };
  
  const handleBiometricLogin = async () => {
    if (!isBiometricAvailable) {
      onToast('Biometric login is not available on this device', 'error');
      return;
    }

    const storedCredentialId = localStorage.getItem('cryptopope_biometric_credential');
    const storedUserId = localStorage.getItem('cryptopope_biometric_user_id');
    
    if (!storedCredentialId || !storedUserId) {
      onToast('No biometric credentials found. Please log in with password first and set up biometrics in Settings.', 'error');
      return;
    }

    setIsBiometricLoading(true);

    try {
      // Create challenge
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      // Request biometric authentication from device
      const credential = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: 60000,
          userVerification: 'required',
          rpId: window.location.hostname,
          allowCredentials: [{
            id: Uint8Array.from(atob(storedCredentialId), c => c.charCodeAt(0)),
            type: 'public-key',
            transports: ['internal'],
          }],
        },
      }) as PublicKeyCredential | null;

      if (!credential) {
        throw new Error('Biometric authentication cancelled');
      }

      const response = credential.response as AuthenticatorAssertionResponse;
      
      // Call backend to verify and create session
      const { data, error } = await supabase.functions.invoke('biometric-login', {
        body: {
          credential_id: storedCredentialId,
          signature: btoa(String.fromCharCode(...new Uint8Array(response.signature))),
          authenticator_data: btoa(String.fromCharCode(...new Uint8Array(response.authenticatorData))),
          client_data_json: btoa(String.fromCharCode(...new Uint8Array(response.clientDataJSON))),
        },
      });

      if (error) throw error;

      if (data.success && data.token_hash) {
        // Use the token_hash from server to create a client-side session
        const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
          token_hash: data.token_hash,
          type: 'email',
        });

        if (verifyError) {
          console.error('OTP verify error:', verifyError);
          throw new Error('Failed to complete biometric login. Please try password login.');
        }

        if (verifyData?.session) {
          localStorage.setItem('cryptopope_onboarded', 'true');
          onToast('Welcome back!', 'success');
          navigate('/app', { replace: true });
        } else {
          throw new Error('Session creation failed. Please try password login.');
        }
      } else if (data.success) {
        // Fallback if no token_hash
        onToast('Biometric verified but session creation failed. Please log in with password.', 'error');
      } else {
        throw new Error(data.error || 'Biometric login failed');
      }
    } catch (error) {
      console.error('Biometric error:', error);
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          onToast('Biometric authentication was cancelled', 'error');
        } else {
          onToast(error.message || 'Biometric authentication failed', 'error');
        }
      }
    } finally {
      setIsBiometricLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center px-4 py-4 pt-safe">
        <button
          onClick={() => onNavigate('onboarding')}
          className="p-2 rounded-xl hover:bg-secondary transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col px-6 pb-8 pb-safe">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          {/* Logo - Changed from V to CP */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-emerald-400 flex items-center justify-center shadow-lg mb-6">
            <span className="text-xl font-bold text-white">CP</span>
          </div>
          
          <h1 className="text-3xl font-bold mb-2">Welcome Back</h1>
          <p className="text-muted-foreground">Sign in to Crypto Pope</p>
        </motion.div>
        
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          onSubmit={handleSubmit}
          className="space-y-4 flex-1"
        >
          {/* Email */}
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-muted-foreground">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="email"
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
            <label htmlFor="password" className="text-sm font-medium text-muted-foreground">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="password"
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
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-sm text-destructive">{errors.password}</p>
            )}
          </div>
          
          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setRememberMe(!rememberMe)}
              className="flex items-center gap-2"
            >
              <div className={cn(
                "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors",
                rememberMe ? "bg-accent border-accent" : "border-muted-foreground"
              )}>
                {rememberMe && (
                  <motion.svg
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-3 h-3 text-white"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M2 6l3 3 5-5" />
                  </motion.svg>
                )}
              </div>
              <span className="text-sm text-muted-foreground">Remember me</span>
            </button>
            
            <button
              type="button"
              onClick={() => onNavigate('forgot-password')}
              className="text-sm text-accent hover:underline"
            >
              Forgot password?
            </button>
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
              'Sign In'
            )}
          </Button>
          
          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-border" />
            <span className="text-sm text-muted-foreground">or</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          
          {/* Biometric Login */}
          <Button
            type="button"
            variant="outline"
            onClick={handleBiometricLogin}
            disabled={isBiometricLoading}
            className={cn(
              "w-full h-14 rounded-2xl text-base font-medium",
              isBiometricAvailable && "border-accent/50 hover:bg-accent/10"
            )}
          >
            {isBiometricLoading ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <Fingerprint className={cn(
                "w-5 h-5 mr-2",
                isBiometricAvailable && "text-accent"
              )} />
            )}
            {isBiometricAvailable ? 'Sign in with Biometrics' : 'Biometrics Not Available'}
          </Button>
          
          {/* Sign Up Link */}
          <div className="text-center mt-8">
            <span className="text-muted-foreground">Don't have an account? </span>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="text-accent font-semibold hover:underline"
            >
              Sign Up
            </button>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
