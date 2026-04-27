import { motion } from 'framer-motion';
import { Sun, Moon, Stars } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

const themes = [
  { id: 'light' as const, label: 'Light', icon: Sun, beta: true },
  { id: 'dark' as const, label: 'Dark', icon: Moon },
  { id: 'midnight' as const, label: 'Midnight', icon: Stars },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center gap-1 p-1 bg-secondary rounded-xl">
      {themes.map((t) => {
        const Icon = t.icon;
        const isActive = theme === t.id;
        
        return (
          <motion.button
            key={t.id}
            onClick={() => setTheme(t.id)}
            className={cn(
              "relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            whileTap={{ scale: 0.95 }}
          >
            {isActive && (
              <motion.div
                layoutId="theme-indicator"
                className="absolute inset-0 bg-accent rounded-lg"
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
            <Icon className="w-4 h-4 relative z-10" />
            <span className="relative z-10 hidden sm:inline">{t.label}</span>{t.beta && <span className="beta-badge relative z-10">Beta</span>}
          </motion.button>
        );
      })}
    </div>
  );
}
