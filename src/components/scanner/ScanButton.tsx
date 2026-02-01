import React from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { ScanBarcode } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScanButtonProps extends Omit<ButtonProps, 'onClick'> {
  onScanClick: () => void;
  compact?: boolean;
}

export const ScanButton: React.FC<ScanButtonProps> = ({
  onScanClick,
  compact = false,
  className,
  ...props
}) => {
  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? 'icon' : 'default'}
      onClick={onScanClick}
      className={cn(
        'relative overflow-hidden group',
        compact && 'h-10 w-10',
        className
      )}
      {...props}
    >
      <ScanBarcode className={cn('w-4 h-4', !compact && 'mr-2')} />
      {!compact && 'Scanner'}
      <span className="absolute inset-0 bg-primary/5 scale-0 group-hover:scale-100 transition-transform rounded-md" />
    </Button>
  );
};
