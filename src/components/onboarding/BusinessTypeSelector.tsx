import React from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { BUSINESS_TYPES, BusinessType } from '@/types';
import { Store, Shirt, UtensilsCrossed, Pill, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BusinessTypeSelectorProps {
  value: BusinessType;
  onChange: (value: BusinessType) => void;
  disabled?: boolean;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Store,
  Shirt,
  UtensilsCrossed,
  Pill,
  Wrench,
};

export const BusinessTypeSelector: React.FC<BusinessTypeSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onChange(v as BusinessType)}
      className="grid gap-3"
      disabled={disabled}
    >
      {BUSINESS_TYPES.map((type) => {
        const Icon = iconMap[type.icon] || Store;
        const isSelected = value === type.value;
        
        return (
          <div key={type.value}>
            <RadioGroupItem
              value={type.value}
              id={type.value}
              className="peer sr-only"
            />
            <Label
              htmlFor={type.value}
              className={cn(
                'flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all',
                'hover:bg-muted/50',
                isSelected 
                  ? 'border-primary bg-primary/5' 
                  : 'border-muted hover:border-muted-foreground/30',
                disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className={cn(
                'flex items-center justify-center w-12 h-12 rounded-lg',
                isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              )}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className={cn(
                  'font-medium',
                  isSelected && 'text-primary'
                )}>
                  {type.label}
                </p>
                <p className="text-sm text-muted-foreground">
                  {type.description}
                </p>
              </div>
            </Label>
          </div>
        );
      })}
    </RadioGroup>
  );
};
