import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Package, Tag, ShoppingBag, Apple, Coffee, Milk, FolderOpen } from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Package,
  Tag,
  ShoppingBag,
  Apple,
  Coffee,
  Milk,
  FolderOpen,
};

interface CategoryBadgeProps {
  categoryId: string | null | undefined;
  size?: 'sm' | 'md';
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({
  categoryId,
  size = 'sm',
}) => {
  const { categories } = useCategories();
  
  if (!categoryId) return null;
  
  const category = categories.find(c => c.id === categoryId);
  if (!category) return null;
  
  const IconComponent = CATEGORY_ICONS[category.icone || 'Package'] || Package;
  
  return (
    <Badge
      variant="secondary"
      className={`flex items-center gap-1 ${size === 'sm' ? 'text-xs px-2 py-0.5' : 'px-3 py-1'}`}
      style={{ backgroundColor: category.couleur + '20', color: category.couleur, borderColor: category.couleur }}
    >
      <IconComponent className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      {category.nom}
    </Badge>
  );
};
