import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, User, Mail, Lock, Shield, Camera, Mic,
  Bell, Fingerprint, Smartphone, Eye, EyeOff, Check,
  AlertTriangle, ChevronRight, LogIn, LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/useAuth';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface PermissionStatus {
  camera: 'granted' | 'denied' | 'prompt';
  microphone: 'granted' | 'denied' | 'prompt';
  notifications: 'granted' | 'denied' | 'default';
  biometric: boolean;
}

export function AccountManagementPage() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { 
    isSubscribed, 
    subscribe, 
    unsubscribe,
    requestCameraPermission,
    requestMicrophonePermission,
    checkBiometricSupport
  } = usePushNotifications();

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [requireLoginEverytime, setRequireLoginEverytime] = useState(
    localStorage.getItem('cp_require_login') === 'true'
  );
  const [biometricEnabled, setBiometricEnabled] = useState(
    localStorage.getItem('cp_biometric_enabled') === 'true'
  );
  const [isSaving, setIsSaving] = useState(false);
  const [permissions, setPermissions] = useState<PermissionStatus>({
    camera: 'prompt',
    microphone: 'prompt',
    notifications: 'default',
    biometric: false,
  });

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    try {
      // Check camera permission
      const cameraPermission = await navigator.permissions.query({ name: 'camera' as PermissionName });
      
      // Check microphone permission  
      const micPermission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      
      // Check biometric support
      const biometricSupported = await checkBiometricSupport();

      setPermissions({
        camera: cameraPermission.state as 'granted' | 'denied' | 'prompt',
        microphone: micPermission.state as 'granted' | 'denied' | 'prompt',
        notifications: Notification.permission,
        biometric: biometricSupported,
      });
    } catch (error) {
      console.error('Error checking permissions:', error);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName })
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestCameraPermission = async () => {
    const granted = await requestCameraPermission();
    if (granted) {
      setPermissions(prev => ({ ...prev, camera: 'granted' }));
    }
  };

  const handleRequestMicPermission = async () => {
    const granted = await requestMicrophonePermission();
    if (granted) {
      setPermissions(prev => ({ ...prev, microphone: 'granted' }));
    }
  };

  const handleToggleNotifications = async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  };

  const handleToggleLoginRequired = (checked: boolean) => {
    setRequireLoginEverytime(checked);
    localStorage.setItem('cp_require_login', String(checked));
  };

  const handleToggleBiometric = async (checked: boolean) => {
    setBiometricEnabled(checked);
    localStorage.setItem('cp_biometric_enabled', String(checked));
    
    if (checked && permissions.biometric) {
      // In a real app, you'd register the biometric credential here
      console.log('Biometric enabled');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth/login');
  };

  return (
    <div className="min-h-screen bg-background pb-safe">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="flex items-center gap-4 px-4 h-14">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl hover:bg-secondary transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Account Management</h1>
        </div>
      </header>

      <div className="px-4 py-6 space-y-6 max-w-lg mx-auto">
        {/* Profile Section */}
        <section className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-accent" />
            Profile Information
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Display Name</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Email</label>
              <Input
                value={email}
                disabled
                className="bg-secondary/50"
              />
              <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
            </div>

            <Button
              className="w-full btn-accent"
              onClick={handleSaveProfile}
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </section>

        {/* Security Section */}
        <section className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4 text-accent" />
            Security Settings
          </h2>

          <div className="space-y-4">
            {/* Biometric Login */}
            <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
              <div className="flex items-center gap-3">
                <Fingerprint className="w-5 h-5 text-accent" />
                <div>
                  <p className="font-medium">Biometric Login</p>
                  <p className="text-xs text-muted-foreground">
                    {permissions.biometric ? 'Use fingerprint or face ID' : 'Not supported on this device'}
                  </p>
                </div>
              </div>
              <Switch
                checked={biometricEnabled}
                onCheckedChange={handleToggleBiometric}
                disabled={!permissions.biometric}
              />
            </div>

            {/* Require Login Every Time */}
            <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
              <div className="flex items-center gap-3">
                <LogIn className="w-5 h-5 text-accent" />
                <div>
                  <p className="font-medium">Require Login Every Time</p>
                  <p className="text-xs text-muted-foreground">Always ask for credentials</p>
                </div>
              </div>
              <Switch
                checked={requireLoginEverytime}
                onCheckedChange={handleToggleLoginRequired}
              />
            </div>

            {/* Change Password */}
            <button
              className="w-full flex items-center justify-between p-3 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors"
              onClick={() => navigate('/auth/forgot-password')}
            >
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-accent" />
                <span className="font-medium">Change Password</span>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            {/* Transaction PIN */}
            <button
              className="w-full flex items-center justify-between p-3 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors"
              onClick={() => navigate('/app/settings')}
            >
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-accent" />
                <span className="font-medium">Transaction PIN</span>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </section>

        {/* Permissions Section */}
        <section className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-accent" />
            App Permissions
          </h2>

          <div className="space-y-4">
            {/* Push Notifications */}
            <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-accent" />
                <div>
                  <p className="font-medium">Push Notifications</p>
                  <p className="text-xs text-muted-foreground">
                    {permissions.notifications === 'granted' ? 'Enabled' : 
                     permissions.notifications === 'denied' ? 'Blocked in browser' : 'Not enabled'}
                  </p>
                </div>
              </div>
              <Switch
                checked={isSubscribed}
                onCheckedChange={handleToggleNotifications}
              />
            </div>

            {/* Camera */}
            <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
              <div className="flex items-center gap-3">
                <Camera className="w-5 h-5 text-accent" />
                <div>
                  <p className="font-medium">Camera Access</p>
                  <p className="text-xs text-muted-foreground">
                    {permissions.camera === 'granted' ? 'Granted' : 
                     permissions.camera === 'denied' ? 'Denied' : 'Not requested'}
                  </p>
                </div>
              </div>
              {permissions.camera !== 'granted' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRequestCameraPermission}
                >
                  Request
                </Button>
              )}
              {permissions.camera === 'granted' && (
                <Check className="w-5 h-5 text-success" />
              )}
            </div>

            {/* Microphone */}
            <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
              <div className="flex items-center gap-3">
                <Mic className="w-5 h-5 text-accent" />
                <div>
                  <p className="font-medium">Microphone Access</p>
                  <p className="text-xs text-muted-foreground">
                    {permissions.microphone === 'granted' ? 'Granted' : 
                     permissions.microphone === 'denied' ? 'Denied' : 'Not requested'}
                  </p>
                </div>
              </div>
              {permissions.microphone !== 'granted' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRequestMicPermission}
                >
                  Request
                </Button>
              )}
              {permissions.microphone === 'granted' && (
                <Check className="w-5 h-5 text-success" />
              )}
            </div>
          </div>
        </section>

        {/* Sign Out */}
        <Button
          variant="outline"
          className="w-full text-destructive border-destructive/30 hover:bg-destructive/10"
          onClick={handleSignOut}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
