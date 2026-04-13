import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Camera, Check, AlertCircle, Loader2, FileText, User, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

type KYCStep = 'intro' | 'id-front' | 'id-back' | 'selfie' | 'review' | 'submitted';

interface UploadedFile {
  name: string;
  preview: string;
  file: File;
}

export function KYCPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState<KYCStep>('intro');
  const [idFront, setIdFront] = useState<UploadedFile | null>(null);
  const [idBack, setIdBack] = useState<UploadedFile | null>(null);
  const [selfie, setSelfie] = useState<UploadedFile | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('File must be under 5MB'); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Only JPG, PNG, or WebP allowed'); return; }
    setError('');
    const preview = URL.createObjectURL(file);
    const uploaded = { name: file.name, preview, file };
    if (step === 'id-front') { setIdFront(uploaded); setStep('id-back'); }
    else if (step === 'id-back') { setIdBack(uploaded); setStep('selfie'); }
    else if (step === 'selfie') { setSelfie(uploaded); setStep('review'); }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!user || !idFront || !idBack || !selfie) return;
    setIsSubmitting(true);
    setError('');
    try {
      // Upload files to Supabase storage
      const uploads = [
        { file: idFront.file, path: `${user.id}/id-front-${Date.now()}.${idFront.file.name.split('.').pop()}` },
        { file: idBack.file, path: `${user.id}/id-back-${Date.now()}.${idBack.file.name.split('.').pop()}` },
        { file: selfie.file, path: `${user.id}/selfie-${Date.now()}.${selfie.file.name.split('.').pop()}` },
      ];
      
      for (const upload of uploads) {
        const { error: uploadError } = await supabase.storage.from('kyc-documents').upload(upload.path, upload.file, { upsert: true });
        if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);
      }
      
      // Update profile KYC status
      await supabase.from('profiles').update({ kyc_status: 'pending' }).eq('user_id', user.id);
      setStep('submitted');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { id: 'id-front' as KYCStep, label: 'ID Front', icon: CreditCard, done: !!idFront },
    { id: 'id-back' as KYCStep, label: 'ID Back', icon: CreditCard, done: !!idBack },
    { id: 'selfie' as KYCStep, label: 'Selfie', icon: User, done: !!selfie },
  ];

  return (
    <div className="min-h-screen bg-background pb-safe">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/30">
        <div className="flex items-center gap-4 px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Identity Verification</h1>
        </div>
      </header>

      <div className="px-4 py-6 space-y-6 max-w-lg mx-auto">
        {/* Progress */}
        {step !== 'intro' && step !== 'submitted' && (
          <div className="flex gap-2">
            {steps.map((s) => (
              <div key={s.id} className="flex-1">
                <div className={cn(
                  "h-1.5 rounded-full transition-colors",
                  s.done ? "bg-accent" : step === s.id ? "bg-accent/40" : "bg-secondary"
                )} />
                <p className="text-[10px] text-muted-foreground mt-1 text-center">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 'intro' && (
            <motion.div key="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
              <div className="text-center py-6">
                <div className="w-20 h-20 rounded-3xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-10 h-10 text-accent" />
                </div>
                <h2 className="text-2xl font-bold">Verify Your Identity</h2>
                <p className="text-muted-foreground text-sm mt-2 max-w-[280px] mx-auto">
                  KYC verification is required for withdrawals above $1,000. Your data is encrypted and secure.
                </p>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3.5 bg-card rounded-xl border border-border/30">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center"><CreditCard className="w-4 h-4 text-blue-400" /></div>
                  <div><p className="font-medium text-sm">Government ID</p><p className="text-[11px] text-muted-foreground">Front and back of your ID card or passport</p></div>
                </div>
                <div className="flex items-center gap-3 p-3.5 bg-card rounded-xl border border-border/30">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center"><Camera className="w-4 h-4 text-violet-400" /></div>
                  <div><p className="font-medium text-sm">Selfie Photo</p><p className="text-[11px] text-muted-foreground">A clear photo of your face for verification</p></div>
                </div>
              </div>
              
              <Button className="w-full h-12 rounded-2xl bg-accent hover:bg-accent/90 text-accent-foreground font-semibold" onClick={() => setStep('id-front')}>
                Start Verification
              </Button>
            </motion.div>
          )}

          {(step === 'id-front' || step === 'id-back' || step === 'selfie') && (
            <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="space-y-5">
              <div className="text-center">
                <h2 className="text-xl font-bold">
                  {step === 'id-front' ? 'ID Card — Front' : step === 'id-back' ? 'ID Card — Back' : 'Take a Selfie'}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {step === 'selfie' ? 'Take a clear photo of your face' : 'Take a clear photo of your ID'}
                </p>
              </div>
              
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-[4/3] border-2 border-dashed border-border/50 rounded-2xl flex flex-col items-center justify-center gap-3 hover:border-accent/40 hover:bg-accent/5 transition-colors"
              >
                <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center">
                  {step === 'selfie' ? <Camera className="w-8 h-8 text-muted-foreground" /> : <Upload className="w-8 h-8 text-muted-foreground" />}
                </div>
                <div>
                  <p className="font-medium text-sm">Tap to upload</p>
                  <p className="text-[11px] text-muted-foreground">JPG, PNG or WebP, max 5MB</p>
                </div>
              </button>
              
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" capture={step === 'selfie' ? 'user' : 'environment'} className="hidden" onChange={handleFileSelect} />
              
              {error && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-xl text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                </div>
              )}
            </motion.div>
          )}

          {step === 'review' && (
            <motion.div key="review" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
              <h2 className="text-xl font-bold text-center">Review Documents</h2>
              
              <div className="grid grid-cols-3 gap-3">
                {[{ label: 'ID Front', file: idFront }, { label: 'ID Back', file: idBack }, { label: 'Selfie', file: selfie }].map((item) => (
                  <div key={item.label} className="text-center">
                    <div className="aspect-square rounded-xl overflow-hidden bg-secondary border border-border/30">
                      {item.file && <img src={item.file.preview} alt={item.label} className="w-full h-full object-cover" />}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1.5">{item.label}</p>
                    <Check className="w-3.5 h-3.5 text-success mx-auto mt-0.5" />
                  </div>
                ))}
              </div>
              
              {error && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-xl text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                </div>
              )}
              
              <Button className="w-full h-12 rounded-2xl bg-accent hover:bg-accent/90 font-semibold" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</> : 'Submit for Review'}
              </Button>
            </motion.div>
          )}

          {step === 'submitted' && (
            <motion.div key="submitted" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12 space-y-4">
              <div className="w-20 h-20 rounded-full bg-success/15 flex items-center justify-center mx-auto">
                <Check className="w-10 h-10 text-success" />
              </div>
              <h2 className="text-2xl font-bold">Documents Submitted</h2>
              <p className="text-sm text-muted-foreground max-w-[260px] mx-auto">
                Your identity verification is being reviewed. This usually takes 1-2 business days.
              </p>
              <Button variant="outline" className="rounded-2xl mt-4" onClick={() => navigate(-1)}>
                Back to Profile
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
