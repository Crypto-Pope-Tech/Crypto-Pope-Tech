import { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  className?: string;
  color?: string;
  showGradient?: boolean;
}

export function Sparkline({ 
  data, 
  width = 100, 
  height = 32, 
  className,
  color,
  showGradient = true,
}: SparklineProps) {
  const { path, gradientPath, isPositive } = useMemo(() => {
    if (data.length < 2) return { path: '', gradientPath: '', isPositive: true };
    
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((value - min) / range) * (height - 4) - 2;
      return { x, y };
    });
    
    const pathString = points
      .map((point, i) => `${i === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');
    
    // Create gradient fill path
    const gradientPathString = `${pathString} L ${width} ${height} L 0 ${height} Z`;
    
    const isPositive = data[data.length - 1] >= data[0];
    
    return { path: pathString, gradientPath: gradientPathString, isPositive };
  }, [data, width, height]);
  
  const strokeColor = color || (isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))');
  const gradientId = useMemo(() => `sparkline-gradient-${Math.random().toString(36).substr(2, 9)}`, []);
  
  return (
    <svg 
      width={width} 
      height={height} 
      className={cn("overflow-visible", className)}
      role="img"
      aria-label="Price sparkline chart"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.3" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      
      {showGradient && (
        <path
          d={gradientPath}
          fill={`url(#${gradientId})`}
        />
      )}
      
      <path
        d={path}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
