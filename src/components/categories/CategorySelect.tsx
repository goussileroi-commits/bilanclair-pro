import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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

interface CategorySelectProps {
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const CategorySelect: React.FC<CategorySelectProps> = ({
  value,
  onChange,
  placeholder = "Sélectionner une catégorie",
  disabled = false,
}) => {
  const { categories, isLoading } = useCategories();

  return (
    <Select
      value={value || "none"}
      onValueChange={(val) => onChange(val === "none" ? null : val)}
      disabled={disabled || isLoading}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">
          <span className="text-muted-foreground">Aucune catégorie</span>
        </SelectItem>
        {categories.map((cat) => {
          const IconComponent = CATEGORY_ICONS[cat.icone || 'Package'] || Package;
          return (
            <SelectItem key={cat.id} value={cat.id}>
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: cat.couleur }}
                >
                  <IconComponent className="w-2.5 h-2.5 text-white" />
                </div>
                {cat.nom}
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
};
