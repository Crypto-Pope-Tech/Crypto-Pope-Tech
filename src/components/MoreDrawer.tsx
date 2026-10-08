import { Bot, Bell, BellRing, BrainCircuit, Clock3, Copy, CreditCard, HandCoins, Headphones, History, Repeat2, ScanFace, Settings, User, Users, WalletCards, X, Rss, CandlestickChart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { haptic } from '@/lib/mobile';

interface MoreDrawerProps { open: boolean; onOpenChange: (open: boolean) => void; onNavigate: (page: string) => void; }
const groups = [
  { title: 'Trade & Earn', items: [
    ['trade','Trade',CandlestickChart], ['swap','Swap',Repeat2], ['copy-trading','Copy Trading',Copy], ['trading-bot','Trading Bot',Bot], ['price-alerts','Price Alerts',BellRing], ['assistant','AI Assistant',BrainCircuit], ['earn','Earn',HandCoins],
  ]},
  { title: 'Money', items: [
    ['wallet','Wallet',WalletCards], ['transfer','Transfer',WalletCards], ['deposit','Deposit',CreditCard], ['withdraw','Withdraw',Clock3], ['referrals','Referrals',Users], ['transactions','History & Export',History],
  ]},
  { title: 'Account & Security', items: [
    ['feed','Community',Rss], ['profile','Profile',User], ['kyc','KYC Verification',ScanFace], ['settings','Settings & 2FA',Settings], ['notifications','Notifications',Bell], ['support','Support',Headphones],
  ]},
] as const;

export function MoreDrawer({ open, onOpenChange, onNavigate }: MoreDrawerProps) {
  const go = (page: string) => { haptic(); onOpenChange(false); onNavigate(page); };
  return <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
    <DrawerContent className="mx-auto max-h-[88dvh] max-w-lg rounded-t-[28px] border-border/60 bg-background">
      <DrawerHeader className="flex flex-row items-start justify-between px-5 text-left">
        <div><DrawerTitle>More</DrawerTitle><DrawerDescription>Everything in Crypto Pope, one tap away.</DrawerDescription></div>
        <Button type="button" variant="ghost" size="icon" onClick={() => onOpenChange(false)} aria-label="Close More menu" className="-mr-2 -mt-2 h-11 w-11 shrink-0 rounded-full"><X className="h-5 w-5" /></Button>
      </DrawerHeader>
      <div className="overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        {groups.map((group) => <section key={group.title} className="mb-5"><h3 className="section-label mb-2 px-1">{group.title}</h3><div className="grid grid-cols-3 gap-2">
          {group.items.map(([id,label,Icon]) => <Button key={id} variant="ghost" onClick={() => go(id)} className="h-[82px] min-w-0 flex-col gap-2 rounded-2xl border border-border/50 bg-card px-1 text-center shadow-card"><Icon className="h-5 w-5" strokeWidth={1.7}/><span className="max-w-full text-[11px] leading-tight">{label}</span></Button>)}
        </div></section>)}
      </div>
    </DrawerContent>
  </Drawer>;
}