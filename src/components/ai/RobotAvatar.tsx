import { cn } from '@/lib/utils';

interface RobotAvatarProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export function RobotAvatar({ className, size = 'md', animated = false }: RobotAvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
  };

  return (
    <div 
      className={cn(
        'rounded-full flex items-center justify-center bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 shadow-lg',
        sizeClasses[size],
        animated && 'animate-pulse',
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={cn(
          'text-white',
          size === 'sm' && 'w-5 h-5',
          size === 'md' && 'w-6 h-6',
          size === 'lg' && 'w-10 h-10'
        )}
      >
        {/* Robot head */}
        <rect x="5" y="6" width="14" height="12" rx="3" fill="currentColor" opacity="0.9" />
        
        {/* Antenna */}
        <path d="M12 6V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="2" r="1.5" fill="currentColor" />
        
        {/* Eyes */}
        <circle cx="9" cy="11" r="1.5" fill="#1a1a2e" />
        <circle cx="15" cy="11" r="1.5" fill="#1a1a2e" />
        
        {/* Eye shine */}
        <circle cx="9.5" cy="10.5" r="0.5" fill="white" opacity="0.8" />
        <circle cx="15.5" cy="10.5" r="0.5" fill="white" opacity="0.8" />
        
        {/* Mouth - smile */}
        <path 
          d="M9 14.5C9.5 15.5 10.5 16 12 16C13.5 16 14.5 15.5 15 14.5" 
          stroke="#1a1a2e" 
          strokeWidth="1.5" 
          strokeLinecap="round" 
        />
        
        {/* Side panels */}
        <rect x="3" y="9" width="2" height="4" rx="1" fill="currentColor" opacity="0.7" />
        <rect x="19" y="9" width="2" height="4" rx="1" fill="currentColor" opacity="0.7" />
        
        {/* Neck */}
        <rect x="10" y="18" width="4" height="2" rx="0.5" fill="currentColor" opacity="0.8" />
        
        {/* Body hint */}
        <path 
          d="M8 20H16" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round" 
          opacity="0.6"
        />
      </svg>
    </div>
  );
}
