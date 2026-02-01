import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, FolderPlus, Package } from 'lucide-react';
import { useProducts } from '@/hooks/useOrganizationData';
import { useOrganization } from '@/hooks/useOrganization';
import { formatMoney, calculateCoutUnitaireReel } from '@/utils/formatters';
import { logError } from '@/lib/logger';

interface ProductEntry {
  id: string;
  nom_produit: string;
  prix_achat_unitaire: string;
  quantite_achetee: string;
  prix_vente_prevu: string;
}

export const CategoryPurchase: React.FC = () => {
  const { createMutation } = useProducts();
  const { organization } = useOrganization();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [step, setStep] = useState<'products' | 'fees'>('products');
  const [products, setProducts] = useState<ProductEntry[]>([]);
  const [fraisTransport, setFraisTransport] = useState('0');
  const [fraisTaxes, setFraisTaxes] = useState('0');
  const [fraisAutres, setFraisAutres] = useState('0');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addProduct = () => {
    setProducts([
      ...products,
      {
        id: crypto.randomUUID(),
        nom_produit: '',
        prix_achat_unitaire: '',
        quantite_achetee: '1',
        prix_vente_prevu: '',
      },
    ]);
  };

  const removeProduct = (id: string) => {
    setProducts(products.filter((p) => p.id !== id));
  };

  const updateProduct = (id: string, field: keyof ProductEntry, value: string) => {
    setProducts(products.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const totalAchat = products.reduce((sum, p) => {
    const prix = parseFloat(p.prix_achat_unitaire) || 0;
    const qty = parseInt(p.quantite_achetee) || 1;
    return sum + prix * qty;
  }, 0);

  const totalFrais = (parseFloat(fraisTransport) || 0) + (parseFloat(fraisTaxes) || 0) + (parseFloat(fraisAutres) || 0);

  const totalUnits = products.reduce((sum, p) => sum + (parseInt(p.quantite_achetee) || 1), 0);

  const fraisParUnite = totalUnits > 0 ? totalFrais / totalUnits : 0;

  const resetForm = () => {
    setProducts([]);
    setFraisTransport('0');
    setFraisTaxes('0');
    setFraisAutres('0');
    setStep('products');
  };

  const handleSubmit = async () => {
    if (products.length === 0) return;

    setIsSubmitting(true);

    try {
      for (const product of products) {
        const qty = parseInt(product.quantite_achetee) || 1;
        const prixAchat = parseFloat(product.prix_achat_unitaire) || 0;
        const fraisLotProduit = fraisParUnite * qty;
        const coutReel = calculateCoutUnitaireReel(prixAchat, qty, fraisLotProduit);

        await createMutation.mutateAsync({
          nom_produit: product.nom_produit,
          prix_achat_unitaire: prixAchat,
          quantite_achetee: qty,
          frais_lot: fraisLotProduit,
          cout_unitaire_reel: coutReel,
          prix_vente_prevu: parseFloat(product.prix_vente_prevu) || 0,
          organization_id: organization?.id || null,
        });
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      logError('CategoryPurchase.handleSubmit', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isValid = products.length > 0 && products.every(
    (p) => p.nom_produit && p.prix_achat_unitaire && p.prix_vente_prevu
  );

  return (
    <Dialog open={isDialogOpen} onOpenChange={(open) => {
      setIsDialogOpen(open);
      if (!open) resetForm();
    }}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <FolderPlus className="w-4 h-4 mr-2" />
          Catégorie
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderPlus className="w-5 h-5" />
            Achat par catégorie
          </DialogTitle>
          <DialogDescription>
            {step === 'products' 
              ? 'Ajoutez tous les produits de cet achat groupé'
              : 'Ajoutez les frais globaux de cet achat'}
          </DialogDescription>
        </DialogHeader>

        {step === 'products' ? (
          <div className="space-y-4 py-4">
            {products.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-8">
                  <Package className="w-10 h-10 text-muted-foreground mb-3" />
                  <p className="text-muted-foreground mb-3">Aucun produit ajouté</p>
                  <Button onClick={addProduct} variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Ajouter un produit
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {products.map((product, index) => (
                  <Card key={product.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <h4 className="font-medium text-sm">Produit {index + 1}</h4>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => removeProduct(product.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                      <div className="grid gap-3">
                        <div>
                          <Label>Nom du produit</Label>
                          <Input
                            value={product.nom_produit}
                            onChange={(e) => updateProduct(product.id, 'nom_produit', e.target.value)}
                            placeholder="Ex: Pommes Gala"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label>Prix d'achat</Label>
                            <Input
                              type="number"
                              value={product.prix_achat_unitaire}
                              onChange={(e) => updateProduct(product.id, 'prix_achat_unitaire', e.target.value)}
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <Label>Stock</Label>
                            <Input
                              type="number"
                              min="1"
                              value={product.quantite_achetee}
                              onChange={(e) => updateProduct(product.id, 'quantite_achetee', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Prix vente</Label>
                            <Input
                              type="number"
                              value={product.prix_vente_prevu}
                              onChange={(e) => updateProduct(product.id, 'prix_vente_prevu', e.target.value)}
                              placeholder="0"
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button onClick={addProduct} variant="outline" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter un autre produit
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Nombre de produits</span>
                <span className="font-medium">{products.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total achat</span>
                <span className="font-medium">{formatMoney(totalAchat)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <Label htmlFor="transport">Frais de transport</Label>
                <Input
                  id="transport"
                  type="number"
                  value={fraisTransport}
                  onChange={(e) => setFraisTransport(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="taxes">Taxes</Label>
                <Input
                  id="taxes"
                  type="number"
                  value={fraisTaxes}
                  onChange={(e) => setFraisTaxes(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="autres">Autres frais</Label>
                <Input
                  id="autres"
                  type="number"
                  value={fraisAutres}
                  onChange={(e) => setFraisAutres(e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Total frais</span>
                <span className="font-semibold">{formatMoney(totalFrais)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Frais par unité</span>
                <span className="font-semibold text-primary">{formatMoney(fraisParUnite)}</span>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {step === 'products' ? (
            <>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
              <Button onClick={() => setStep('fees')} disabled={!isValid}>
                Continuer
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep('products')}>
                Retour
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? 'Enregistrement...' : 'Enregistrer les produits'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
