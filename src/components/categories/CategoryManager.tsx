import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, FolderOpen, Package, Tag, ShoppingBag, Apple, Coffee, Milk } from 'lucide-react';
import { useCategories, Category } from '@/hooks/useCategories';
import { cn } from '@/lib/utils';

const CATEGORY_COLORS = [
  '#6366f1', // indigo
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // emerald
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ef4444', // red
  '#06b6d4', // cyan
];

const CATEGORY_ICONS = [
  { name: 'Package', icon: Package },
  { name: 'Tag', icon: Tag },
  { name: 'ShoppingBag', icon: ShoppingBag },
  { name: 'Apple', icon: Apple },
  { name: 'Coffee', icon: Coffee },
  { name: 'Milk', icon: Milk },
  { name: 'FolderOpen', icon: FolderOpen },
];

const getIconComponent = (iconName: string) => {
  const found = CATEGORY_ICONS.find(i => i.name === iconName);
  return found?.icon || Package;
};

interface CategoryManagerProps {
  onCategorySelect?: (categoryId: string | null) => void;
  selectedCategoryId?: string | null;
  showFilter?: boolean;
  showManagement?: boolean;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  onCategorySelect,
  selectedCategoryId,
  showFilter = true,
  showManagement = true,
}) => {
  const { categories, isLoading, createCategory, updateCategory, deleteCategory } = useCategories();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [nom, setNom] = useState('');
  const [couleur, setCouleur] = useState(CATEGORY_COLORS[0]);
  const [icone, setIcone] = useState('Package');

  const resetForm = () => {
    setNom('');
    setCouleur(CATEGORY_COLORS[0]);
    setIcone('Package');
    setEditingCategory(null);
  };

  const handleOpenDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setNom(category.nom);
      setCouleur(category.couleur);
      setIcone(category.icone || 'Package');
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingCategory) {
      await updateCategory.mutateAsync({
        id: editingCategory.id,
        nom,
        couleur,
        icone,
      });
    } else {
      await createCategory.mutateAsync({
        nom,
        couleur,
        icone,
      });
    }
    
    setIsDialogOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    await deleteCategory.mutateAsync(id);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtres par catégorie */}
      {showFilter && onCategorySelect && (
        <div className="flex flex-wrap gap-2">
          <Badge
            variant={selectedCategoryId === null ? "default" : "outline"}
            className="cursor-pointer px-3 py-1"
            onClick={() => onCategorySelect(null)}
          >
            Tous
          </Badge>
          {categories.map((cat) => {
            const IconComponent = getIconComponent(cat.icone || 'Package');
            return (
              <Badge
                key={cat.id}
                variant={selectedCategoryId === cat.id ? "default" : "outline"}
                className="cursor-pointer px-3 py-1 flex items-center gap-1"
                style={selectedCategoryId === cat.id ? { backgroundColor: cat.couleur } : {}}
                onClick={() => onCategorySelect(cat.id)}
              >
                <IconComponent className="w-3 h-3" />
                {cat.nom}
              </Badge>
            );
          })}
        </div>
      )}

      {/* Gestion des catégories (seulement si showManagement est true) */}
      {showManagement && (
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" onClick={() => handleOpenDialog()}>
            <Plus className="w-4 h-4 mr-2" />
            Catégorie
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
              </DialogTitle>
              <DialogDescription>
                Organisez vos produits par catégorie
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nom">Nom de la catégorie</Label>
                <Input
                  id="nom"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Ex: Fruits et Légumes"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Couleur</Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all",
                        couleur === color ? "border-foreground scale-110" : "border-transparent"
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => setCouleur(color)}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Icône</Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_ICONS.map(({ name, icon: Icon }) => (
                    <button
                      key={name}
                      type="button"
                      className={cn(
                        "w-10 h-10 rounded-lg border flex items-center justify-center transition-all",
                        icone === name 
                          ? "border-primary bg-primary/10 text-primary" 
                          : "border-border hover:border-primary/50"
                      )}
                      onClick={() => setIcone(name)}
                    >
                      <Icon className="w-5 h-5" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Prévisualisation */}
              <div className="space-y-2">
                <Label>Prévisualisation</Label>
                <Badge
                  className="px-3 py-1 flex items-center gap-1 w-fit"
                  style={{ backgroundColor: couleur }}
                >
                  {React.createElement(getIconComponent(icone), { className: "w-3 h-3" })}
                  {nom || 'Ma catégorie'}
                </Badge>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={createCategory.isPending || updateCategory.isPending}>
                {editingCategory ? 'Enregistrer' : 'Créer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      )}

      {/* Liste des catégories existantes (seulement si showManagement est true) */}
      {showManagement && categories.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {categories.map((cat) => {
            const IconComponent = getIconComponent(cat.icone || 'Package');
            return (
              <Card key={cat.id} className="overflow-hidden">
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: cat.couleur }}
                    >
                      <IconComponent className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-medium text-sm">{cat.nom}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleOpenDialog(cat)}
                    >
                      <Pencil className="w-3 h-3" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Supprimer la catégorie ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Les produits de cette catégorie ne seront pas supprimés mais n'auront plus de catégorie assignée.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(cat.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Supprimer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
