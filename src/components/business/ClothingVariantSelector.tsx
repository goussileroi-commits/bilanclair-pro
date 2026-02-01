import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Variant {
  size: string;
  color: string;
  stock: number;
}

interface ClothingVariantSelectorProps {
  variants: Variant[];
  selectedVariant?: Variant;
  onVariantSelect: (variant: Variant) => void;
}

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL'];

const COLOR_MAP: Record<string, string> = {
  noir: '#000000',
  blanc: '#FFFFFF',
  rouge: '#EF4444',
  bleu: '#3B82F6',
  vert: '#22C55E',
  jaune: '#EAB308',
  orange: '#F97316',
  rose: '#EC4899',
  violet: '#8B5CF6',
  gris: '#6B7280',
  marron: '#92400E',
  beige: '#D4B896',
};

export const ClothingVariantSelector: React.FC<ClothingVariantSelectorProps> = ({
  variants,
  selectedVariant,
  onVariantSelect,
}) => {
  const [selectedSize, setSelectedSize] = useState<string | null>(selectedVariant?.size || null);
  const [selectedColor, setSelectedColor] = useState<string | null>(selectedVariant?.color || null);

  // Get unique sizes and colors
  const sizes = [...new Set(variants.map(v => v.size))]
    .sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b));
  const colors = [...new Set(variants.map(v => v.color))];

  // Get available variants based on selection
  const getAvailableColors = (size: string | null) => {
    if (!size) return colors;
    return variants.filter(v => v.size === size && v.stock > 0).map(v => v.color);
  };

  const getAvailableSizes = (color: string | null) => {
    if (!color) return sizes;
    return variants.filter(v => v.color === color && v.stock > 0).map(v => v.size);
  };

  const getVariant = (size: string, color: string) => {
    return variants.find(v => v.size === size && v.color === color);
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    if (selectedColor) {
      const variant = getVariant(size, selectedColor);
      if (variant) {
        onVariantSelect(variant);
      }
    }
  };

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
    if (selectedSize) {
      const variant = getVariant(selectedSize, color);
      if (variant) {
        onVariantSelect(variant);
      }
    }
  };

  const availableColors = getAvailableColors(selectedSize);
  const availableSizes = getAvailableSizes(selectedColor);

  return (
    <div className="space-y-4">
      {/* Size selector */}
      <div className="space-y-2">
        <Label>Taille</Label>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => {
            const isAvailable = availableSizes.includes(size);
            const isSelected = selectedSize === size;
            
            return (
              <Button
                key={size}
                type="button"
                variant={isSelected ? "default" : "outline"}
                size="sm"
                disabled={!isAvailable}
                onClick={() => handleSizeSelect(size)}
                className={cn(
                  'min-w-[48px]',
                  !isAvailable && 'opacity-50 line-through'
                )}
              >
                {size}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Color selector */}
      <div className="space-y-2">
        <Label>Couleur</Label>
        <div className="flex flex-wrap gap-2">
          {colors.map((color) => {
            const isAvailable = availableColors.includes(color);
            const isSelected = selectedColor === color;
            const bgColor = COLOR_MAP[color.toLowerCase()] || '#6B7280';
            
            return (
              <button
                key={color}
                type="button"
                disabled={!isAvailable}
                onClick={() => handleColorSelect(color)}
                className={cn(
                  'w-8 h-8 rounded-full border-2 transition-all',
                  isSelected ? 'ring-2 ring-primary ring-offset-2' : 'ring-0',
                  !isAvailable && 'opacity-30',
                  bgColor === '#FFFFFF' && 'border-muted'
                )}
                style={{ backgroundColor: bgColor }}
                title={color}
              />
            );
          })}
        </div>
        {selectedColor && (
          <p className="text-sm text-muted-foreground capitalize">{selectedColor}</p>
        )}
      </div>

      {/* Stock info */}
      {selectedSize && selectedColor && (
        <div className="p-3 bg-muted rounded-lg">
          {(() => {
            const variant = getVariant(selectedSize, selectedColor);
            if (!variant) {
              return <p className="text-sm text-destructive">Combinaison non disponible</p>;
            }
            return (
              <div className="flex items-center justify-between">
                <span className="text-sm">
                  {selectedSize} - <span className="capitalize">{selectedColor}</span>
                </span>
                <Badge variant={variant.stock > 3 ? "default" : variant.stock > 0 ? "secondary" : "destructive"}>
                  {variant.stock > 0 ? `${variant.stock} en stock` : 'Rupture'}
                </Badge>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
