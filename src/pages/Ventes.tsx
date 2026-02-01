import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Plus, ShoppingCart, AlertTriangle, Check, ChevronsUpDown, Search, Package, User, ScanBarcode } from 'lucide-react';
import { SaleReceiptShare } from '@/components/sales/SaleReceiptShare';
import { BarcodeScanner } from '@/components/scanner/BarcodeScanner';
import { ScanButton } from '@/components/scanner/ScanButton';
import { useBarcodeLookup } from '@/hooks/useBarcodeLookup';
import { useProducts, useSales } from '@/hooks/useOrganizationData';
import { useStock } from '@/hooks/useStock';
import { useOrganization } from '@/hooks/useOrganization';
import { useBusinessFeatures } from '@/hooks/useBusinessFeatures';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { useEmployeeProducts } from '@/hooks/useEmployeeProducts';
import { useEmployeeSales } from '@/hooks/useEmployeeSales';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureGate } from '@/components/subscription/FeatureGate';
import { DeleteSaleDialog } from '@/components/sales/DeleteSaleDialog';
import { SalesDateFilter, DateFilterType, getDateRange } from '@/components/sales/SalesDateFilter';
import { formatMoney, formatDate, formatTime, calculateBenefice } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function VentesContent() {
  const { isAdmin, organization } = useOrganization();
  const { employeeSession, isEmployeeLoggedIn } = useEmployeeSession();
  const features = useBusinessFeatures();
  
  // Use different hooks based on user type
  const adminProduits = useProducts();
  const adminVentes = useSales();
  const employeeProduits = useEmployeeProducts();
  const employeeSales = useEmployeeSales();
  
  const produits = isEmployeeLoggedIn ? employeeProduits.produits : adminProduits.data;
  const ventes = isEmployeeLoggedIn ? employeeSales.ventes : adminVentes.data;
  const isLoading = isEmployeeLoggedIn ? employeeSales.isLoading : adminVentes.isLoading;
  const createVenteMutation = isEmployeeLoggedIn ? employeeSales.createVente : adminVentes.createMutation;
  const deleteVenteMutation = isEmployeeLoggedIn ? null : adminVentes.deleteMutation;
  
  
  const { getStockRestant, hasEnoughStock } = useStock(produits, ventes);
  const { lookupBarcode, isSearching: isBarcodeSearching } = useBarcodeLookup(produits);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Date filter state
  const [dateFilterType, setDateFilterType] = useState<DateFilterType>('all');
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>();
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>();
  
  // Form state
  const [selectedProduit, setSelectedProduit] = useState<any>(null);
  const [quantite, setQuantite] = useState('1');
  const [prixVente, setPrixVente] = useState('');

  // Pour les services, pas de vérification de stock
  const stockRestant = features.showStock && selectedProduit ? getStockRestant(selectedProduit.id) : 999;
  const quantiteNum = parseInt(quantite) || 0;
  const isStockInsuffisant = features.showStock && selectedProduit && quantiteNum > stockRestant;

  const isVenteEnPerte = selectedProduit && 
    parseFloat(prixVente) < selectedProduit.cout_unitaire_reel;

  const beneficePrevisonnel = selectedProduit 
    ? calculateBenefice(
        parseFloat(prixVente) || 0,
        selectedProduit.cout_unitaire_reel,
        quantiteNum
      )
    : 0;

  const resetForm = () => {
    setSelectedProduit(null);
    setQuantite('1');
    setPrixVente('');
  };

  const handleSelectProduit = (produit: any) => {
    setSelectedProduit(produit);
    setPrixVente(String(produit.prix_vente_prevu));
    setIsComboboxOpen(false);
  };

  const handleBarcodeScan = async (barcode: string) => {
    const result = await lookupBarcode(barcode);
    
    if (result.found && result.product) {
      // Find full product info from local list to get accurate stock
      const fullProduct = produits.find(p => p.id === result.product!.id) || result.product;
      handleSelectProduit(fullProduct);
      
      // Open dialog if not already open
      if (!isDialogOpen) {
        setIsDialogOpen(true);
      }
      
      // Haptic and visual feedback
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }
    } else {
      // Product not found
      const { toast } = await import('sonner');
      toast.error(`Produit non trouvé pour le code: ${barcode}`, {
        description: 'Vous pouvez associer ce code à un produit dans la page Produits.',
        duration: 5000,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduit) return;

    const qte = features.showQuantity ? (parseInt(quantite) || 1) : 1;
    
    // Vérifier le stock (seulement si stock activé)
    if (features.showStock && !hasEnoughStock(selectedProduit.id, qte)) {
      toast.error(`Stock insuffisant ! Il reste seulement ${stockRestant} unité(s) en stock.`);
      return;
    }

    const pv = parseFloat(prixVente) || 0;
    const ca = pv * qte;
    const benefice = calculateBenefice(pv, selectedProduit.cout_unitaire_reel, qte);

    await createVenteMutation.mutateAsync({
      produit_id: selectedProduit.id,
      nom_produit: selectedProduit.nom_produit,
      date: new Date().toISOString().split('T')[0],
      heure: new Date().toTimeString().split(' ')[0],
      quantite_vendue: qte,
      cout_unitaire_reel: selectedProduit.cout_unitaire_reel,
      prix_vente_unitaire: pv,
      chiffre_affaires: ca,
      benefice_ligne: benefice,
      organization_id: isEmployeeLoggedIn ? employeeSession?.organizationId : organization?.id || null,
    });

    setIsDialogOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    if (deleteVenteMutation) {
      await deleteVenteMutation.mutateAsync(id);
    }
  };

  // Filter ventes by date
  const filteredVentes = useMemo(() => {
    let filtered = ventes;
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(v =>
        v.nom_produit.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply date filter
    const { start, end } = getDateRange(dateFilterType, customStartDate, customEndDate);
    if (start && end) {
      filtered = filtered.filter(v => {
        const venteDate = new Date(v.date);
        return venteDate >= start && venteDate <= end;
      });
    }
    
    return filtered;
  }, [ventes, searchQuery, dateFilterType, customStartDate, customEndDate]);

  // Stats for filtered period
  const statsVentes = filteredVentes;
  const caTotal = statsVentes.reduce((sum, v) => sum + v.chiffre_affaires, 0);
  const beneficeTotal = statsVentes.reduce((sum, v) => sum + v.benefice_ligne, 0);

  // Produits avec stock disponible (ou tous si stock désactivé)
  const produitsDisponibles = features.showStock 
    ? produits.filter(p => getStockRestant(p.id) > 0)
    : produits;

  // Check if user can delete (only admin can delete)
  const canDelete = isAdmin && !isEmployeeLoggedIn;

  return (
    <div className="animate-fade-in">
      {/* Barcode Scanner Modal */}
      <BarcodeScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleBarcodeScan}
      />

      <PageHeader
        title={features.saleLabelPlural}
        description={isEmployeeLoggedIn ? `Connecté en tant que ${employeeSession?.employeeName}` : `Enregistrez et suivez vos ${features.saleLabelPlural.toLowerCase()}`}
        action={
          <div className="flex items-center gap-2">
            <ScanButton 
              onScanClick={() => setIsScannerOpen(true)}
              compact
              title="Scanner un code-barres"
            />
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  {features.saleLabel === 'Commande' ? 'Nouvelle commande' : features.saleLabel === 'Prestation' ? 'Nouvelle prestation' : 'Nouvelle vente'}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit}>
                  <DialogHeader>
                    <DialogTitle>Enregistrer {features.saleLabel === 'Prestation' ? 'une' : 'une'} {features.saleLabel.toLowerCase()}</DialogTitle>
                    <DialogDescription>
                      Sélectionnez {features.productLabel === 'Prestation' ? 'une' : 'un'} {features.productLabel.toLowerCase()} et entrez les détails
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    {/* Sélection du produit avec scanner */}
                    <div className="space-y-2">
                      <Label>{features.productLabel}</Label>
                      <div className="flex gap-2">
                        <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                          <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={isComboboxOpen}
                          className="w-full justify-between"
                        >
                          {selectedProduit ? (
                            <div className="flex items-center gap-2">
                              <span>{selectedProduit.nom_produit}</span>
                              <Badge variant="secondary" className="text-xs">
                                Stock: {stockRestant}
                              </Badge>
                            </div>
                          ) : (
                            "Sélectionner un produit..."
                          )}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Rechercher un produit..." />
                          <CommandList>
                            <CommandEmpty>Aucun produit trouvé.</CommandEmpty>
                            <CommandGroup heading="Produits disponibles">
                              {produitsDisponibles.map((produit) => {
                                const stock = getStockRestant(produit.id);
                                return (
                                  <CommandItem
                                    key={produit.id}
                                    value={produit.nom_produit}
                                    onSelect={() => handleSelectProduit(produit)}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        selectedProduit?.id === produit.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    <div className="flex-1">
                                      <div className="flex items-center justify-between">
                                        <span>{produit.nom_produit}</span>
                                        <Badge variant="outline" className="ml-2 text-xs">
                                          <Package className="w-3 h-3 mr-1" />
                                          {stock}
                                        </Badge>
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {formatMoney(produit.prix_vente_prevu)}
                                      </div>
                                    </div>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                            {produits.length > produitsDisponibles.length && (
                              <CommandGroup heading="Stock épuisé">
                                {produits.filter(p => getStockRestant(p.id) <= 0).map((produit) => (
                                  <CommandItem
                                    key={produit.id}
                                    value={produit.nom_produit}
                                    disabled
                                    className="opacity-50"
                                  >
                                    <div className="flex-1">
                                      <div className="flex items-center justify-between">
                                        <span>{produit.nom_produit}</span>
                                        <Badge variant="destructive" className="ml-2 text-xs">
                                          Épuisé
                                        </Badge>
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                        </Popover>
                        <ScanButton 
                          onScanClick={() => setIsScannerOpen(true)}
                          compact
                          title="Scanner un code-barres"
                        />
                      </div>
                    </div>

                  {selectedProduit && (
                    <>
                      {/* Info stock (seulement si activé) */}
                      {features.showStock && (
                      <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">{features.stockLabel} disponible</span>
                        </div>
                        <Badge variant={stockRestant > 5 ? "default" : stockRestant > 0 ? "secondary" : "destructive"}>
                          {stockRestant} unité{stockRestant > 1 ? 's' : ''}
                        </Badge>
                      </div>
                      )}

                      <div className={features.showQuantity ? "grid grid-cols-2 gap-4" : ""}>
                        {features.showQuantity && (
                        <div className="space-y-2">
                          <Label htmlFor="quantite">Quantité</Label>
                          <Input
                            id="quantite"
                            type="number"
                            min="1"
                            max={features.showStock ? stockRestant : undefined}
                            value={quantite}
                            onChange={(e) => setQuantite(e.target.value)}
                            required
                            className={isStockInsuffisant ? 'border-destructive' : ''}
                          />
                          {isStockInsuffisant && (
                            <p className="text-xs text-destructive">
                              Max: {stockRestant} unité(s)
                            </p>
                          )}
                        </div>
                        )}
                        <div className="space-y-2">
                          <Label htmlFor="prixVente">Prix {features.businessType === 'services' ? 'de la prestation' : 'de vente unitaire'}</Label>
                          <Input
                            id="prixVente"
                            type="number"
                            value={prixVente}
                            onChange={(e) => setPrixVente(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      {/* Alerte stock insuffisant (seulement si stock activé) */}
                      {features.showStock && isStockInsuffisant && (
                        <Alert variant="destructive">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            Stock insuffisant ! Vous ne pouvez pas vendre plus de {stockRestant} unité(s).
                          </AlertDescription>
                        </Alert>
                      )}

                      {/* Alerte vente en perte (seulement si marge activée) */}
                      {features.showMargin && isVenteEnPerte && !isStockInsuffisant && (
                        <Alert variant="destructive">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            ⚠️ Attention : Cette vente est en perte ! Le prix de vente ({formatMoney(parseFloat(prixVente))}) 
                            est inférieur au coût réel ({formatMoney(selectedProduit.cout_unitaire_reel)}).
                          </AlertDescription>
                        </Alert>
                      )}

                      {/* Récapitulatif */}
                      <div className="rounded-lg bg-muted p-4 space-y-2">
                        {features.showMargin && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Coût unitaire réel</span>
                          <span>{formatMoney(selectedProduit.cout_unitaire_reel)}</span>
                        </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Chiffre d'affaires</span>
                          <span className="font-semibold">
                            {formatMoney((parseFloat(prixVente) || 0) * quantiteNum)}
                          </span>
                        </div>
                        {features.showStock && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Stock après vente</span>
                          <span className={cn(
                            'font-semibold',
                            stockRestant - quantiteNum <= 0 ? 'text-destructive' : ''
                          )}>
                            {Math.max(0, stockRestant - quantiteNum)} unité(s)
                          </span>
                        </div>
                        )}
                        {features.showMargin && (
                        <div className="flex justify-between text-sm border-t border-border pt-2 mt-2">
                          <span className="text-muted-foreground">Bénéfice</span>
                          <span className={cn(
                            'font-bold',
                            beneficePrevisonnel >= 0 ? 'text-success' : 'text-danger'
                          )}>
                            {beneficePrevisonnel >= 0 ? '+' : ''}{formatMoney(beneficePrevisonnel)}
                          </span>
                        </div>
                        )}
                      </div>
                    </>
                  )}
                  </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Annuler
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={!selectedProduit || createVenteMutation.isPending || isStockInsuffisant || quantiteNum <= 0}
                    className={isVenteEnPerte && !isStockInsuffisant ? 'bg-destructive hover:bg-destructive/90' : ''}
                  >
                    {isVenteEnPerte ? 'Confirmer la vente en perte' : 'Confirmer la vente'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          </div>
        }
      />

      {/* Date Filter */}
      <div className="mb-4">
        <SalesDateFilter
          filterType={dateFilterType}
          customStartDate={customStartDate}
          customEndDate={customEndDate}
          onFilterChange={setDateFilterType}
          onCustomDateChange={(start, end) => {
            setCustomStartDate(start);
            setCustomEndDate(end);
          }}
        />
      </div>

      {/* Stats rapides */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">
              CA {dateFilterType === 'today' ? "aujourd'hui" : 'période'}
            </p>
            <p className="text-xl font-bold">{formatMoney(caTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">
              Bénéfice {dateFilterType === 'today' ? "aujourd'hui" : 'période'}
            </p>
            <p className={cn(
              'text-xl font-bold',
              beneficeTotal >= 0 ? 'text-success' : 'text-danger'
            )}>
              {beneficeTotal >= 0 ? '+' : ''}{formatMoney(beneficeTotal)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Barre de recherche */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher une vente..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Liste des ventes */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : filteredVentes.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ShoppingCart className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">Aucune vente</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery ? 'Aucune vente ne correspond à votre recherche' : 'Enregistrez votre première vente'}
            </p>
            {!searchQuery && produitsDisponibles.length > 0 && (
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Nouvelle vente
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredVentes.map((vente) => (
            <Card key={vente.id} className="card-hover">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground truncate">
                        {vente.nom_produit}
                      </h3>
                      <span className="text-xs text-muted-foreground">
                        x{vente.quantite_vendue}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{formatDate(vente.date)}</span>
                      <span>{formatTime(vente.heure)}</span>
                    </div>
                    
                    {/* Employee name display */}
                    {vente.employee_name && (
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <User className="w-3 h-3" />
                        <span>Vendu par : <span className="font-medium text-foreground">{vente.employee_name}</span></span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <span>
                        <span className="text-muted-foreground">PV:</span>{' '}
                        <span className="font-medium">{formatMoney(vente.prix_vente_unitaire)}</span>
                      </span>
                      <span>
                        <span className="text-muted-foreground">CA:</span>{' '}
                        <span className="font-medium">{formatMoney(vente.chiffre_affaires)}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className={cn(
                      'text-right font-bold',
                      vente.benefice_ligne >= 0 ? 'text-success' : 'text-danger'
                    )}>
                      {vente.benefice_ligne >= 0 ? '+' : ''}{formatMoney(vente.benefice_ligne)}
                    </div>

                    {/* Share receipt button */}
                    <SaleReceiptShare 
                      vente={vente}
                      organizationName={organization?.name}
                      ownerName={organization?.owner_name || undefined}
                    />

                    {/* Only show delete button for admin */}
                    {canDelete && (
                      <DeleteSaleDialog
                        saleId={vente.id}
                        saleName={vente.nom_produit}
                        onDelete={() => handleDelete(vente.id)}
                      />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Wrapper avec FeatureGate
export default function Ventes() {
  return (
    <FeatureGate feature="sales">
      <VentesContent />
    </FeatureGate>
  );
}
