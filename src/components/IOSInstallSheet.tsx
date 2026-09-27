import { useEffect, useState } from 'react';
import { Share, PlusSquare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';

const DISMISSED = 'cryptopope_ios_install_dismissed';

export function IOSInstallSheet() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    if (ios && !standalone && !localStorage.getItem(DISMISSED)) setOpen(true);
  }, []);
  const dismiss = () => { localStorage.setItem(DISMISSED, 'true'); setOpen(false); };
  return <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
    <DrawerContent className="mx-auto max-w-lg rounded-t-[28px] border-border/60 bg-background">
      <DrawerHeader className="text-left">
        <div className="mb-3 flex items-start justify-between"><img src="/favicon.png" alt="Crypto Pope" className="h-14 w-14 rounded-2xl object-cover" /><Button variant="ghost" size="icon" onClick={dismiss} aria-label="Dismiss"><X className="h-5 w-5" /></Button></div>
        <DrawerTitle>Install Crypto Pope</DrawerTitle>
        <DrawerDescription>Add the app to your iPhone for a full-screen experience.</DrawerDescription>
      </DrawerHeader>
      <div className="space-y-3 px-4 pb-8">
        <div className="flex items-center gap-3 rounded-2xl bg-secondary p-4"><Share className="h-5 w-5" /><span className="text-sm">Tap Share in Safari.</span></div>
        <div className="flex items-center gap-3 rounded-2xl bg-secondary p-4"><PlusSquare className="h-5 w-5" /><span className="text-sm">Choose Add to Home Screen, then Add.</span></div>
        <Button variant="outline" className="h-12 w-full" onClick={dismiss}>Not now</Button>
      </div>
    </DrawerContent>
  </Drawer>;
}