import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { PinSetupModal } from '@/components/PinSetupModal';
import { PinInput } from '@/components/PinInput';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCurrency, CURRENCY_OPTIONS } from '@/hooks/useCurrency';
import {
  Shield,
  Bell,
  Palette,
  Globe,
  Lock,
  Smartphone,
  Eye,
  EyeOff,
  ChevronRight,
  Check,
  AlertTriangle,
  Fingerprint,
  User,
  Loader2
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, session } = useAuth();
  const { toast } = useToast();
  const { currency, setCurrency, symbol } = useCurrency();
  
  const [hasPin, setHasPin] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [showPinVerify, setShowPinVerify] = useState(false);
  const [pinVerifyAction, setPinVerifyAction] = useState<'reset' | null>(null);
  const [pinError, setPinError] = useState<string>();
  const [isVerifying, setIsVerifying] = useState(false);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [hasBiometric, setHasBiometric] = useState(false);
  const [isRegisteringBiometric, setIsRegisteringBiometric] = useState(false);
  
  // Settings state
  const [notifications, setNotifications] = useState({
    priceAlerts: true,
    transactions: true,
    marketing: false,
    security: true,
  });
  
  const [privacy, setPrivacy] = useState({
    hideBalances: false,
    twoFactorEnabled: false,
  });

  useEffect(() => {
    checkPinStatus();
    checkBiometricAvailability();
    checkBiometricCredentials();
  }, [user]);

  const checkPinStatus = async () => {
    if (!user || !session) return;
    
    try {
      const response = await supabase.functions.invoke('verify-transaction-pin', {
        body: { action: 'check' },
      });

      if (response.data && !response.data.error) {
        setHasPin(response.data.hasPin);
      }
    } catch (error) {
      console.error('Error checking PIN status:', error);
    }
  };

  const checkBiometricAvailability = async () => {
    if (window.PublicKeyCredential) {
      try {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        setIsBiometricAvailable(available);
      } catch (e) {
        console.log('Biometric check failed:', e);
      }
    }
  };

  const checkBiometricCredentials = async () => {
    const credentialId = localStorage.getItem('cryptopope_biometric_credential');
    const userId = localStorage.getItem('cryptopope_biometric_user_id');
    setHasBiometric(!!(credentialId && userId));
  };

  const handleRegisterBiometric = async () => {
    if (!user || !session || !isBiometricAvailable) return;
    
    setIsRegisteringBiometric(true);
    
    try {
      // Create credential
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: 'Crypto Pope',
            id: window.location.hostname,
          },
          user: {
            id: Uint8Array.from(user.id, c => c.charCodeAt(0)),
            name: user.email || '',
            displayName: user.email?.split('@')[0] || 'User',
          },
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' },  // ES256
            { alg: -257, type: 'public-key' }, // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 60000,
        },
      }) as PublicKeyCredential | null;

      if (!credential) {
        throw new Error('No credential returned');
      }

      // Get the raw ID and public key
      const credentialId = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)));
      const response = credential.response as AuthenticatorAttestationResponse;
      const publicKey = btoa(String.fromCharCode(...new Uint8Array(response.getPublicKey() || new ArrayBuffer(0))));

      // Register with backend
      const { data, error } = await supabase.functions.invoke('biometric-register', {
        body: {
          credential_id: credentialId,
          public_key: publicKey,
          device_name: navigator.userAgent.includes('iPhone') ? 'iPhone' : 
                       navigator.userAgent.includes('Android') ? 'Android' : 'Device',
        },
      });

      if (error) throw error;

      if (data.success) {
        // Store credential ID and user ID locally for future auth
        localStorage.setItem('cryptopope_biometric_credential', credentialId);
        localStorage.setItem('cryptopope_biometric_user_id', user.id);
        setHasBiometric(true);
        toast({ title: 'Biometric login enabled!' });
      } else {
        throw new Error(data.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Biometric registration error:', error);
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          toast({ title: 'Biometric registration cancelled', variant: 'destructive' });
        } else {
          toast({ title: error.message, variant: 'destructive' });
        }
      }
    } finally {
      setIsRegisteringBiometric(false);
    }
  };

  const handleRemoveBiometric = () => {
    localStorage.removeItem('cryptopope_biometric_credential');
    localStorage.removeItem('cryptopope_biometric_user_id');
    setHasBiometric(false);
    toast({ title: 'Biometric login disabled' });
  };

  const handlePinReset = () => {
    if (hasPin) {
      setPinVerifyAction('reset');
      setShowPinVerify(true);
    } else {
      setShowPinSetup(true);
    }
  };

  const handlePinVerify = async (pin: string) => {
    setIsVerifying(true);
    setPinError(undefined);

    try {
      const response = await supabase.functions.invoke('verify-transaction-pin', {
        body: { action: 'verify', pin },
      });

      if (response.data?.error) {
        setPinError(response.data.error);
        return;
      }

      if (response.data?.verified) {
        setShowPinVerify(false);
        
        if (pinVerifyAction === 'reset') {
          setShowPinSetup(true);
        }
        
        setPinVerifyAction(null);
      }
    } catch (error) {
      setPinError('Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleNotificationToggle = async (key: keyof typeof notifications, checked: boolean) => {
    setNotifications(prev => ({ ...prev, [key]: checked }));
    
    // Save to database
    if (user) {
      try {
        // In a full implementation, you'd save notification preferences to the database
        toast({ title: `${key === 'priceAlerts' ? 'Price alerts' : key} ${checked ? 'enabled' : 'disabled'}` });
      } catch (error) {
        console.error('Failed to save notification preference:', error);
      }
    }
  };

  const settingsSections = [
    {
      title: 'Security',
      icon: Shield,
      items: [
        {
          id: 'pin',
          icon: Lock,
          title: 'Transaction PIN',
          description: hasPin ? 'PIN is set' : 'Not configured',
          action: (
            <Button variant="outline" size="sm" onClick={handlePinReset}>
              {hasPin ? 'Change' : 'Set Up'}
            </Button>
          ),
          status: hasPin ? 'success' : 'warning',
        },
        {
          id: '2fa',
          icon: Smartphone,
          title: 'Two-Factor Authentication',
          description: privacy.twoFactorEnabled ? 'Enabled' : 'Add extra security',
          action: (
            <Switch 
              checked={privacy.twoFactorEnabled}
              onCheckedChange={(checked) => {
                setPrivacy(prev => ({ ...prev, twoFactorEnabled: checked }));
                toast({ title: checked ? '2FA Enabled' : '2FA Disabled' });
              }}
            />
          ),
          status: privacy.twoFactorEnabled ? 'success' : 'warning',
        },
        {
          id: 'biometric',
          icon: Fingerprint,
          title: 'Biometric Login',
          description: hasBiometric ? 'Enabled' : isBiometricAvailable ? 'Use fingerprint or Face ID' : 'Not available on this device',
          action: isBiometricAvailable ? (
            hasBiometric ? (
              <Button variant="outline" size="sm" onClick={handleRemoveBiometric}>
                Disable
              </Button>
            ) : (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRegisterBiometric}
                disabled={isRegisteringBiometric}
              >
                {isRegisteringBiometric ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Enable'
                )}
              </Button>
            )
          ) : (
            <Switch disabled />
          ),
          status: hasBiometric ? 'success' : isBiometricAvailable ? 'warning' : 'disabled',
        },
      ],
    },
    {
      title: 'Notifications',
      icon: Bell,
      items: [
        {
          id: 'price-alerts',
          icon: Bell,
          title: 'Price Alerts',
          description: 'Get notified on price changes',
          action: (
            <Switch 
              checked={notifications.priceAlerts}
              onCheckedChange={(checked) => handleNotificationToggle('priceAlerts', checked)}
            />
          ),
        },
        {
          id: 'transactions',
          icon: Bell,
          title: 'Transaction Updates',
          description: 'Deposits, withdrawals, trades',
          action: (
            <Switch 
              checked={notifications.transactions}
              onCheckedChange={(checked) => handleNotificationToggle('transactions', checked)}
            />
          ),
        },
        {
          id: 'security-notif',
          icon: Shield,
          title: 'Security Alerts',
          description: 'Login attempts, suspicious activity',
          action: (
            <Switch 
              checked={notifications.security}
              onCheckedChange={(checked) => handleNotificationToggle('security', checked)}
            />
          ),
        },
      ],
    },
    {
      title: 'Privacy',
      icon: Eye,
      items: [
        {
          id: 'hide-balance',
          icon: privacy.hideBalances ? EyeOff : Eye,
          title: 'Hide Balances',
          description: 'Mask portfolio values',
          action: (
            <Switch 
              checked={privacy.hideBalances}
              onCheckedChange={(checked) => setPrivacy(prev => ({ ...prev, hideBalances: checked }))}
            />
          ),
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 relative">
      <div className="bg-atmosphere" />
      <TopBar title="Settings" showBack />
      
      <div className="p-5 space-y-4 max-w-lg mx-auto relative z-10">
        {/* Account Management */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="w-5 h-5 text-primary" />
              Account
            </CardTitle>
          </CardHeader>
          <CardContent>
            <button
              onClick={() => navigate('/account')}
              className="w-full flex items-center justify-between py-3 hover:bg-secondary/30 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                  <User className="w-5 h-5 text-accent" />
                </div>
                <div className="text-left">
                  <span className="font-medium text-sm">Manage Account</span>
                  <p className="text-xs text-muted-foreground">Profile, KYC, verification</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </CardContent>
        </Card>

        {/* Appearance Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Palette className="w-5 h-5 text-primary" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ThemeSwitcher />
          </CardContent>
        </Card>

        {/* Other Settings Sections */}
        {settingsSections.map((section, sectionIndex) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: sectionIndex * 0.1 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <section.icon className="w-5 h-5 text-primary" />
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-0">
                {section.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-3 border-b last:border-0 border-border/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-muted/50 flex items-center justify-center">
                        <item.icon className="w-[18px] h-[18px] text-muted-foreground" strokeWidth={1.5} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{item.title}</span>
                          {item.status === 'success' && (
                            <Badge variant="default" className="h-5 text-xs bg-success/10 text-success border-0">
                              <Check className="w-3 h-3 mr-1" />
                              Active
                            </Badge>
                          )}
                          {item.status === 'warning' && (
                            <Badge variant="outline" className="h-5 text-xs text-warning border-warning/50">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Setup
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{item.description}</span>
                      </div>
                    </div>
                    {item.action}
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        ))}

        {/* Language Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Globe className="w-5 h-5 text-primary" />
              Language & Region
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between py-2">
              <div>
                <span className="font-medium text-sm">Language</span>
                <p className="text-xs text-muted-foreground">English (US)</p>
              </div>
              <Button variant="ghost" size="sm">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <span className="font-medium text-sm">Currency Display</span>
                <p className="text-xs text-muted-foreground">{CURRENCY_OPTIONS.find(c => c.code === currency)?.label} ({symbol})</p>
              </div>
              <select
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value as any);
                  toast({ title: `Currency set to ${e.target.value}` });
                }}
                className="bg-secondary rounded-lg px-3 py-1.5 text-sm font-medium border-0 focus:ring-2 focus:ring-accent"
              >
                {CURRENCY_OPTIONS.map(c => (
                  <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        {/* App Info */}
        <div className="text-center py-4 text-xs text-muted-foreground">
          <p>Crypto Pope v1.0.0</p>
          <p className="mt-1">Made with ❤️ for crypto traders</p>
        </div>
      </div>

      {/* PIN Setup Modal */}
      <PinSetupModal 
        open={showPinSetup} 
        onOpenChange={setShowPinSetup}
        onSuccess={() => {
          setHasPin(true);
          checkPinStatus();
        }}
      />

      {/* PIN Verify Dialog */}
      <Dialog open={showPinVerify} onOpenChange={setShowPinVerify}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Verify Current PIN</DialogTitle>
          </DialogHeader>
          <PinInput
            onComplete={handlePinVerify}
            onCancel={() => {
              setShowPinVerify(false);
              setPinVerifyAction(null);
            }}
            title="Enter Current PIN"
            subtitle="Verify your identity to continue"
            error={pinError}
            isLoading={isVerifying}
          />
        </DialogContent>
      </Dialog>

      <SecondaryNav />
    </div>
  );
}
