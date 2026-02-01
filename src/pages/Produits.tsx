import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Package, Pencil, Trash2, Lock, Search, TrendingUp, TrendingDown, AlertCircle, PackagePlus, Filter, ScanBarcode, Image as ImageIcon, Calendar } from 'lucide-react';
import { useProducts, useSales } from '@/hooks/useOrganizationData';
import { useStock } from '@/hooks/useStock';
import { useStockAlerts } from '@/hooks/useStockAlerts';
import { useOrganization } from '@/hooks/useOrganization';
import { useBusinessFeatures } from '@/hooks/useBusinessFeatures';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureGate, LockedFeatureCard } from '@/components/subscription/FeatureGate';
import { CategoryPurchase } from '@/components/products/CategoryPurchase';
import { CategoryManager } from '@/components/categories/CategoryManager';
import { CategorySelect } from '@/components/categories/CategorySelect';
import { CategoryBadge } from '@/components/categories/CategoryBadge';
import { ProductScanDialog } from '@/components/products/ProductScanDialog';
import { ProductPhotoCapture } from '@/components/products/ProductPhotoCapture';
import { formatMoney, calculateCoutUnitaireReel, calculateMarge } from '@/utils/formatters';
import { cn } from '@/lib/utils';

function ProduitsContent() {
  const { data: produits, isLoading, createMutation, updateMutation, deleteMutation } = useProducts();
  const { data: ventes } = useSales();
  const { user } = useAuth();
  const { organization } = useOrganization();
  const { getStockRestant } = useStock(produits, ventes);
  const features = useBusinessFeatures();
  
  // Activer les alertes de stock faible (seulement si le stock est activé)
  useStockAlerts(features.showStock ? produits : [], features.showStock ? ventes : []);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isScanDialogOpen, setIsScanDialogOpen] = useState(false);
  const [isRestockDialogOpen, setIsRestockDialogOpen] = useState(false);
  const [restockProduit, setRestockProduit] = useState<any>(null);
  const [restockQuantity, setRestockQuantity] = useState('');
  const [restockPrixAchat, setRestockPrixAchat] = useState('');
  const [restockFrais, setRestockFrais] = useState('0');
  const [editingProduit, setEditingProduit] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  
  // Form state
  const [nomProduit, setNomProduit] = useState('');
  const [prixAchat, setPrixAchat] = useState('');
  const [quantiteAchetee, setQuantiteAchetee] = useState('1');
  const [fraisLot, setFraisLot] = useState('0');
  const [prixVentePrevu, setPrixVentePrevu] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [expirationDate, setExpirationDate] = useState<string>('');

  const coutReel = calculateCoutUnitaireReel(
    parseFloat(prixAchat) || 0,
    parseInt(quantiteAchetee) || 1,
    parseFloat(fraisLot) || 0
  );

  const margeEstimee = calculateMarge(parseFloat(prixVentePrevu) || 0, coutReel);

  const resetForm = () => {
    setNomProduit('');
    setPrixAchat('');
    setQuantiteAchetee('1');
    setFraisLot('0');
    setPrixVentePrevu('');
    setCategoryId(null);
    setImageUrl(null);
    setExpirationDate('');
    setEditingProduit(null);
  };

  const handleOpenDialog = (produit?: any) => {
    if (produit) {
      setEditingProduit(produit);
      setNomProduit(produit.nom_produit);
      setPrixAchat(String(produit.prix_achat_unitaire));
      setQuantiteAchetee(String(produit.quantite_achetee));
      setFraisLot(String(produit.frais_lot));
      setPrixVentePrevu(String(produit.prix_vente_prevu));
      setCategoryId(produit.category_id || null);
      setImageUrl(produit.image_url || null);
      setExpirationDate(produit.expiration_date || '');
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const produitData = {
      nom_produit: nomProduit,
      prix_achat_unitaire: parseFloat(prixAchat) || 0,
      quantite_achetee: parseInt(quantiteAchetee) || 1,
      frais_lot: parseFloat(fraisLot) || 0,
      cout_unitaire_reel: coutReel,
      prix_vente_prevu: parseFloat(prixVentePrevu) || 0,
      category_id: categoryId,
      image_url: imageUrl,
      expiration_date: features.businessType === 'pharmacie' && expirationDate ? expirationDate : null,
    };

    if (editingProduit) {
      // Si le produit a des ventes, on ne peut modifier que le nom, le prix de vente prévu et la catégorie
      const updateData = editingProduit.a_des_ventes 
        ? { 
            id: editingProduit.id, 
            nom_produit: nomProduit, 
            prix_vente_prevu: parseFloat(prixVentePrevu) || 0,
            category_id: categoryId,
          }
        : { id: editingProduit.id, ...produitData };
      
      await updateMutation.mutateAsync(updateData);
    } else {
      await createMutation.mutateAsync(produitData);
    }

    setIsDialogOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
  };

  // Réapprovisionnement
  const handleOpenRestock = (produit: any) => {
    setRestockProduit(produit);
    setRestockQuantity('');
    setRestockPrixAchat(String(produit.prix_achat_unitaire));
    setRestockFrais('0');
    setIsRestockDialogOpen(true);
  };

  const handleRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduit) return;

    const newQuantity = parseInt(restockQuantity) || 0;
    if (newQuantity <= 0) return;

    const oldTotal = restockProduit.quantite_achetee;
    const oldTotalCost = restockProduit.prix_achat_unitaire * oldTotal + restockProduit.frais_lot;
    
    const newTotalCost = (parseFloat(restockPrixAchat) || 0) * newQuantity + (parseFloat(restockFrais) || 0);
    const combinedTotal = oldTotal + newQuantity;
    const combinedTotalCost = oldTotalCost + newTotalCost;
    
    // Calculer le nouveau coût unitaire moyen
    const newCoutUnitaire = combinedTotalCost / combinedTotal;

    await updateMutation.mutateAsync({
      id: restockProduit.id,
      quantite_achetee: combinedTotal,
      cout_unitaire_reel: newCoutUnitaire,
      // Mettre à jour le prix d'achat unitaire moyen
      prix_achat_unitaire: combinedTotalCost / combinedTotal,
      frais_lot: restockProduit.frais_lot + (parseFloat(restockFrais) || 0),
    });

    setIsRestockDialogOpen(false);
    setRestockProduit(null);
  };

  const filteredProduits = produits.filter(p => {
    const matchesSearch = p.nom_produit.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategoryFilter === null || p.category_id === selectedCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={features.productLabelPlural}
        description={features.businessDescription}
        action={
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setIsScanDialogOpen(true)}
              >
                <ScanBarcode className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Scanner</span>
              </Button>
              <CategoryPurchase />
              <DialogTrigger asChild>
                <Button onClick={() => handleOpenDialog()}>
                  <Plus className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">{features.productLabel}</span>
                </Button>
              </DialogTrigger>
            </div>
            <DialogContent className="sm:max-w-md">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>
                    {editingProduit ? `Modifier ${features.productLabel.toLowerCase()}` : `${features.addProductLabel}`}
                  </DialogTitle>
                  <DialogDescription>
                    {editingProduit?.a_des_ventes 
                      ? `Ce ${features.productLabel.toLowerCase()} a des ventes. Seuls le nom et le prix de vente peuvent être modifiés.`
                      : `Entrez les informations ${features.productLabel.toLowerCase() === 'prestation' ? 'de la' : 'du'} ${features.productLabel.toLowerCase()}`}
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="nom">Nom {features.productLabel.toLowerCase() === 'prestation' ? 'de la' : 'du'} {features.productLabel.toLowerCase()}</Label>
                    <Input
                      id="nom"
                      value={nomProduit}
                      onChange={(e) => setNomProduit(e.target.value)}
                      placeholder={features.businessType === 'services' ? "Ex: Coupe homme" : features.businessType === 'restaurant_bar' ? "Ex: Pizza Margherita" : "Ex: Pommes Gala"}
                      required
                    />
                  </div>

                  {features.showPurchasePrice && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="prixAchat" className="flex items-center gap-1">
                        Prix d'achat unitaire
                        {editingProduit?.a_des_ventes && <Lock className="w-3 h-3 text-muted-foreground" />}
                      </Label>
                      <Input
                        id="prixAchat"
                        type="number"
                        value={prixAchat}
                        onChange={(e) => setPrixAchat(e.target.value)}
                        placeholder="0"
                        disabled={editingProduit?.a_des_ventes}
                        required
                      />
                    </div>
                    {features.showStock && (
                    <div className="space-y-2">
                      <Label htmlFor="quantite" className="flex items-center gap-1">
                        Stock initial
                        {editingProduit?.a_des_ventes && <Lock className="w-3 h-3 text-muted-foreground" />}
                      </Label>
                      <Input
                        id="quantite"
                        type="number"
                        min="1"
                        value={quantiteAchetee}
                        onChange={(e) => setQuantiteAchetee(e.target.value)}
                        disabled={editingProduit?.a_des_ventes}
                        required
                      />
                    </div>
                    )}
                  </div>
                  )}

                  {features.showLotFees && (
                  <div className="space-y-2">
                    <Label htmlFor="frais" className="flex items-center gap-1">
                      Frais du lot (transport, taxes...)
                      {editingProduit?.a_des_ventes && <Lock className="w-3 h-3 text-muted-foreground" />}
                    </Label>
                    <Input
                      id="frais"
                      type="number"
                      value={fraisLot}
                      onChange={(e) => setFraisLot(e.target.value)}
                      placeholder="0"
                      disabled={editingProduit?.a_des_ventes}
                    />
                  </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="prixVente">Prix de vente prévu</Label>
                    <Input
                      id="prixVente"
                      type="number"
                      value={prixVentePrevu}
                      onChange={(e) => setPrixVentePrevu(e.target.value)}
                      placeholder="0"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Catégorie</Label>
                    <CategorySelect
                      value={categoryId}
                      onChange={setCategoryId}
                    />
                  </div>

                  {/* Date d'expiration - uniquement pour les pharmacies */}
                  {features.businessType === 'pharmacie' && (
                    <div className="space-y-2">
                      <Label htmlFor="expirationDate" className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        Date d'expiration
                      </Label>
                      <Input
                        id="expirationDate"
                        type="date"
                        value={expirationDate}
                        onChange={(e) => setExpirationDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                      />
                      <p className="text-xs text-muted-foreground">
                        Obligatoire pour le suivi des médicaments
                      </p>
                    </div>
                  )}

                  {/* Photo du produit */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Photo du produit
                    </Label>
                    <ProductPhotoCapture
                      value={imageUrl}
                      onChange={setImageUrl}
                      organizationId={organization?.id}
                    />
                  </div>

                  {/* Calculs en temps réel (seulement si marge activée) */}
                  {features.showMargin && (
                  <div className="rounded-lg bg-muted p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Coût unitaire réel</span>
                      <span className="font-semibold">{formatMoney(editingProduit?.a_des_ventes ? editingProduit.cout_unitaire_reel : coutReel)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Marge estimée</span>
                      <span className={cn(
                        'font-semibold',
                        (editingProduit?.a_des_ventes ? calculateMarge(parseFloat(prixVentePrevu) || 0, editingProduit.cout_unitaire_reel) : margeEstimee) >= 0 ? 'text-success' : 'text-danger'
                      )}>
                        {(editingProduit?.a_des_ventes ? calculateMarge(parseFloat(prixVentePrevu) || 0, editingProduit.cout_unitaire_reel) : margeEstimee).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  )}
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {editingProduit ? 'Enregistrer' : 'Ajouter'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Filtres par catégorie (sans gestion de catégories) */}
      <div className="mb-4">
        <CategoryManager 
          onCategorySelect={setSelectedCategoryFilter}
          selectedCategoryId={selectedCategoryFilter}
          showFilter={true}
          showManagement={false}
        />
      </div>

      {/* Barre de recherche */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un produit..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Liste des produits */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : filteredProduits.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">Aucun {features.productLabel.toLowerCase()}</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery ? `Aucun ${features.productLabel.toLowerCase()} ne correspond à votre recherche` : `Commencez par ajouter ${features.productLabel.toLowerCase() === 'prestation' ? 'votre première' : 'votre premier'} ${features.productLabel.toLowerCase()}`}
            </p>
            {!searchQuery && (
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="w-4 h-4 mr-2" />
                {features.addProductLabel}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredProduits.map((produit) => {
            const marge = calculateMarge(produit.prix_vente_prevu, produit.cout_unitaire_reel);
            const isRentable = marge >= 10;
            const stockRestant = features.showStock ? getStockRestant(produit.id) : null;
            const isStockBas = features.showStock && stockRestant !== null && stockRestant <= 3 && stockRestant > 0;
            const isStockEpuise = features.showStock && stockRestant !== null && stockRestant <= 0;
            
            // Calcul expiration pour pharmacies
            const isPharmacy = features.businessType === 'pharmacie';
            const expirationInfo = isPharmacy && produit.expiration_date ? (() => {
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const expDate = new Date(produit.expiration_date);
              expDate.setHours(0, 0, 0, 0);
              const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
              
              if (diffDays < 0) return { status: 'expired', label: 'Expiré', variant: 'destructive' as const };
              if (diffDays <= 7) return { status: 'critical', label: `${diffDays}j`, variant: 'destructive' as const };
              if (diffDays <= 30) return { status: 'warning', label: `${diffDays}j`, variant: 'secondary' as const };
              return { status: 'ok', label: produit.expiration_date, variant: 'outline' as const };
            })() : null;

            return (
              <Card key={produit.id} className="card-hover">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    {/* Image du produit */}
                    {produit.image_url && (
                      <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                        <img 
                          src={produit.image_url} 
                          alt={produit.nom_produit}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <h3 className="font-semibold text-foreground truncate">
                          {produit.nom_produit}
                        </h3>
                        {produit.a_des_ventes && (
                          <Lock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                        )}
                        {features.showMargin && (
                        <Badge className={cn(
                          'flex-shrink-0',
                          isRentable ? 'badge-success' : 'badge-danger'
                        )}>
                          {isRentable ? (
                            <TrendingUp className="w-3 h-3 mr-1" />
                          ) : (
                            <TrendingDown className="w-3 h-3 mr-1" />
                          )}
                          {marge.toFixed(0)}%
                        </Badge>
                        )}
                      </div>
                      
                      {features.showPurchasePrice && (
                      <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                        <div>
                          <span className="text-muted-foreground">Coût réel:</span>
                          <span className="font-medium ml-1">{formatMoney(produit.cout_unitaire_reel)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Prix vente:</span>
                          <span className="font-medium ml-1">{formatMoney(produit.prix_vente_prevu)}</span>
                        </div>
                      </div>
                      )}
                      
                      {!features.showPurchasePrice && (
                      <div className="text-sm mb-2">
                        <span className="text-muted-foreground">Prix:</span>
                        <span className="font-medium ml-1">{formatMoney(produit.prix_vente_prevu)}</span>
                      </div>
                      )}

                      {/* Catégorie */}
                      {produit.category_id && (
                        <div className="mb-2">
                          <CategoryBadge categoryId={produit.category_id} />
                        </div>
                      )}

                      {/* Stock (seulement si activé) */}
                      {features.showStock && stockRestant !== null && (
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant={isStockEpuise ? "destructive" : isStockBas ? "secondary" : "outline"}
                          className="text-xs"
                        >
                          <Package className="w-3 h-3 mr-1" />
                          {features.stockLabel}: {stockRestant} / {produit.quantite_achetee}
                        </Badge>
                        {isStockBas && !isStockEpuise && (
                          <span className="flex items-center text-xs text-amber-500">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Stock bas
                          </span>
                        )}
                        {isStockEpuise && (
                          <span className="flex items-center text-xs text-destructive">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Épuisé
                          </span>
                        )}
                      </div>
                      )}

                      {/* Date d'expiration pour pharmacies */}
                      {isPharmacy && (
                        <div className="flex items-center gap-2 mt-2">
                          <Badge 
                            variant={expirationInfo?.variant || 'outline'}
                            className={cn(
                              "text-xs",
                              expirationInfo?.status === 'critical' && "bg-amber-500",
                              expirationInfo?.status === 'warning' && "bg-yellow-500 text-white"
                            )}
                          >
                            <Calendar className="w-3 h-3 mr-1" />
                            {expirationInfo ? expirationInfo.label : 'Non défini'}
                          </Badge>
                          {expirationInfo?.status === 'expired' && (
                            <span className="flex items-center text-xs text-destructive">
                              <AlertCircle className="w-3 h-3 mr-1" />
                              Retirez de la vente
                            </span>
                          )}
                          {expirationInfo?.status === 'critical' && (
                            <span className="flex items-center text-xs text-amber-600">
                              <AlertCircle className="w-3 h-3 mr-1" />
                              Expire bientôt
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Bouton Réapprovisionner (seulement si stock activé) */}
                      {features.showRestock && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenRestock(produit)}
                        title="Réapprovisionner"
                      >
                        <PackagePlus className="w-4 h-4 text-primary" />
                      </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDialog(produit)}
                        title="Modifier"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={produit.a_des_ventes}
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Supprimer ce produit ?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Cette action est irréversible. Le produit "{produit.nom_produit}" sera définitivement supprimé.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(produit.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Supprimer
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialog de réapprovisionnement */}
      <Dialog open={isRestockDialogOpen} onOpenChange={setIsRestockDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleRestock}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PackagePlus className="w-5 h-5 text-primary" />
                Réapprovisionner
              </DialogTitle>
              <DialogDescription>
                Ajouter du stock pour "{restockProduit?.nom_produit}"
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="p-3 bg-muted rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stock actuel</span>
                  <span className="font-semibold">{restockProduit ? getStockRestant(restockProduit.id) : 0} unités</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="restockQty">Quantité à ajouter</Label>
                <Input
                  id="restockQty"
                  type="number"
                  min="1"
                  value={restockQuantity}
                  onChange={(e) => setRestockQuantity(e.target.value)}
                  placeholder="Ex: 20"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="restockPrix">Prix d'achat unitaire</Label>
                  <Input
                    id="restockPrix"
                    type="number"
                    step="0.01"
                    value={restockPrixAchat}
                    onChange={(e) => setRestockPrixAchat(e.target.value)}
                    placeholder="0"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="restockFrais">Frais supplémentaires</Label>
                  <Input
                    id="restockFrais"
                    type="number"
                    step="0.01"
                    value={restockFrais}
                    onChange={(e) => setRestockFrais(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              {restockQuantity && (
                <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Nouveau stock total</span>
                    <span className="font-bold text-primary">
                      {(restockProduit ? getStockRestant(restockProduit.id) : 0) + (parseInt(restockQuantity) || 0)} unités
                    </span>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsRestockDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                <PackagePlus className="w-4 h-4 mr-2" />
                Ajouter au stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Product Scan Dialog */}
      <ProductScanDialog
        open={isScanDialogOpen}
        onOpenChange={setIsScanDialogOpen}
      />
    </div>
  );
}

// Wrapper avec FeatureGate
export default function Produits() {
  return (
    <FeatureGate feature="products">
      <ProduitsContent />
    </FeatureGate>
  );
}
