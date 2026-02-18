import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  FearGreedIndex, 
  TrendingTokens, 
  PortfolioPerformance, 
  MarketOverview 
} from '@/components/widgets';
import { GripVertical, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, Reorder } from 'framer-motion';

interface WidgetGridProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

interface WidgetConfig {
  id: string;
  name: string;
  component: React.ComponentType<any>;
}

const widgetConfigs: WidgetConfig[] = [
  { id: 'fear-greed', name: 'Fear & Greed Index', component: FearGreedIndex },
  { id: 'portfolio', name: 'Portfolio Performance', component: PortfolioPerformance },
  { id: 'market', name: 'Market Overview', component: MarketOverview },
  { id: 'trending', name: 'Trending Tokens', component: TrendingTokens },
];

export function WidgetGrid({ onToast }: WidgetGridProps) {
  const { user } = useAuth();
  const [widgetOrder, setWidgetOrder] = useState<string[]>(widgetConfigs.map(w => w.id));
  const [enabledWidgets, setEnabledWidgets] = useState<string[]>(widgetConfigs.map(w => w.id));
  const [isEditing, setIsEditing] = useState(false);

  // Load saved layout from database
  useEffect(() => {
    if (!user) return;

    const loadLayout = async () => {
      const { data, error } = await supabase
        .from('user_widget_layouts')
        .select('layout, enabled_widgets')
        .eq('user_id', user.id)
        .single();

      if (data && !error) {
        if (data.layout && Array.isArray(data.layout)) {
          setWidgetOrder(data.layout as string[]);
        }
        if (data.enabled_widgets) {
          setEnabledWidgets(data.enabled_widgets);
        }
      }
    };

    loadLayout();
  }, [user]);

  // Save layout to database
  const saveLayout = async () => {
    if (!user) return;

    const { error } = await supabase
      .from('user_widget_layouts')
      .upsert({
        user_id: user.id,
        layout: widgetOrder as any,
        enabled_widgets: enabledWidgets,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id'
      });

    if (!error) {
      onToast('Layout saved', 'success');
    }
  };

  const toggleWidget = (widgetId: string) => {
    setEnabledWidgets(prev => {
      if (prev.includes(widgetId)) {
        return prev.filter(id => id !== widgetId);
      }
      return [...prev, widgetId];
    });
  };

  const filteredWidgets = widgetOrder.filter(id => enabledWidgets.includes(id));

  return (
    <div className="space-y-4">
      {/* Edit mode toggle */}
      <div className="flex items-center justify-between px-1">
        <h3 className="font-semibold text-sm">Dashboard Widgets</h3>
        <Button
          variant={isEditing ? 'default' : 'ghost'}
          size="sm"
          onClick={() => {
            if (isEditing) {
              saveLayout();
            }
            setIsEditing(!isEditing);
          }}
          className="text-xs"
        >
          <Settings className={cn("w-4 h-4 mr-1", isEditing && "animate-spin")} />
          {isEditing ? 'Save Layout' : 'Customize'}
        </Button>
      </div>

      {/* Widget toggles when editing */}
      {isEditing && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="flex flex-wrap gap-2 p-3 bg-card rounded-xl border border-border/50"
        >
          {widgetConfigs.map(widget => (
            <button
              key={widget.id}
              onClick={() => toggleWidget(widget.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                enabledWidgets.includes(widget.id)
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {widget.name}
            </button>
          ))}
        </motion.div>
      )}

      {/* Widget grid - uses Reorder for drag and drop */}
      <Reorder.Group
        axis="y"
        values={filteredWidgets}
        onReorder={(newFilteredOrder) => {
          // Preserve disabled widgets in their positions, reorder only enabled ones
          const disabledWidgets = widgetOrder.filter(id => !enabledWidgets.includes(id));
          setWidgetOrder([...newFilteredOrder, ...disabledWidgets]);
        }}
        className="space-y-4"
      >
        {filteredWidgets.map(widgetId => {
          const config = widgetConfigs.find(w => w.id === widgetId);
          if (!config) return null;
          
          const WidgetComponent = config.component;

          return (
            <Reorder.Item
              key={widgetId}
              value={widgetId}
              dragListener={isEditing}
              className={cn(
                "bg-card rounded-2xl border border-border/50 overflow-hidden",
                isEditing && "cursor-move"
              )}
            >
              <div className="relative">
                {isEditing && (
                  <div className="absolute top-3 left-3 z-10 p-1.5 rounded-lg bg-background/80 backdrop-blur-sm flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">{config.name}</span>
                  </div>
                )}
                <div className="p-4">
                  <WidgetComponent />
                </div>
              </div>
            </Reorder.Item>
          );
        })}
      </Reorder.Group>

      {filteredWidgets.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No widgets enabled. Click Customize to add widgets.</p>
        </div>
      )}
    </div>
  );
}