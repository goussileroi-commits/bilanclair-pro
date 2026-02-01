import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { BarcodeScanner } from '@/components/scanner/BarcodeScanner';
import { ScanButton } from '@/components/scanner/ScanButton';
import { CategorySelect } from '@/components/categories/CategorySelect';
import { ProductPhotoCapture } from '@/components/products/ProductPhotoCapture';
import { useOpenFoodFacts } from '@/hooks/useOpenFoodFacts';
import { useOrganization } from '@/hooks/useOrganization';
import { useProducts } from '@/hooks/useOrganizationData';
import { useBarcodeLookup } from '@/hooks/useBarcodeLookup';
import { formatMoney, calculateCoutUnitaireReel, calculateMarge } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { 
  ScanBarcode, 
  Package, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  ExternalLink,
  Image as ImageIcon
} from 'lucide-react';
import { toast } from 'sonner';

interface ProductScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ProductScanDialog: React.FC<ProductScanDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const { data: produits, createMutation } = useProducts();
  const { organization } = useOrganization();
  const { lookupBarcode: lookupLocalBarcode } = useBarcodeLookup(produits);
  const { lookupBarcode: lookupOpenFoodFacts, isSearching, error: lookupError } = useOpenFoodFacts();
  
  const [step, setStep] = useState<'scan' | 'result' | 'form'>('scan');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  
  // Product info from scan
  const [scannedProduct, setScannedProduct] = useState<{
    barcode: string;
    name: string;
    brand: string | null;
    category: string | null;
    imageUrl: string | null;
    source: 'openfoodfacts' | 'local' | null;
    existsLocally: boolean;
  } | null>(null);
  
  // Form state
  const [nomProduit, setNomProduit] = useState('');
  const [prixAchat, setPrixAchat] = useState('');
  const [quantiteAchetee, setQuantiteAchetee] = useState('1');
  const [fraisLot, setFraisLot] = useState('0');
  const [prixVentePrevu, setPrixVentePrevu] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [barcode, setBarcode] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const coutReel = calculateCoutUnitaireReel(
    parseFloat(prixAchat) || 0,
    parseInt(quantiteAchetee) || 1,
    parseFloat(fraisLot) || 0
  );

  const margeEstimee = calculateMarge(parseFloat(prixVentePrevu) || 0, coutReel);

  const resetAll = () => {
    setStep('scan');
    setScannedProduct(null);
    setNomProduit('');
    setPrixAchat('');
    setQuantiteAchetee('1');
    setFraisLot('0');
    setPrixVentePrevu('');
    setCategoryId(null);
    setBarcode('');
    setManualBarcode('');
    setImageUrl(null);
  };

  const handleClose = () => {
    resetAll();
    onOpenChange(false);
  };

  const handleScan = async (scannedBarcode: string) => {
    setIsScannerOpen(false);
    
    // Vérifier d'abord localement
    const localResult = await lookupLocalBarcode(scannedBarcode);
    
    if (localResult.found && localResult.product) {
      setScannedProduct({
        barcode: scannedBarcode,
        name: localResult.product.nom_produit,
        brand: null,
        category: null,
        imageUrl: null,
        source: 'local',
        existsLocally: true,
      });
      setStep('result');
      return;
    }
    
    // Chercher sur OpenFoodFacts
    const offResult = await lookupOpenFoodFacts(scannedBarcode);
    
    if (offResult.found && offResult.product) {
      setScannedProduct({
        barcode: scannedBarcode,
        name: offResult.product.name,
        brand: offResult.product.brand,
        category: offResult.product.category,
        imageUrl: offResult.product.imageUrl,
        source: 'openfoodfacts',
        existsLocally: false,
      });
      // Préremplir le formulaire
      setNomProduit(offResult.product.name);
      setBarcode(scannedBarcode);
      // Si une image est disponible depuis OpenFoodFacts, l'utiliser
      if (offResult.product.imageUrl) {
        setImageUrl(offResult.product.imageUrl);
      }
      setStep('result');
    } else {
      // Produit non trouvé - aller directement au formulaire
      // Essayer de construire un lien de recherche Google pour aider l'utilisateur
      setScannedProduct({
        barcode: scannedBarcode,
        name: '',
        brand: null,
        category: null,
        imageUrl: null,
        source: null,
        existsLocally: false,
      });
      setBarcode(scannedBarcode);
      setStep('form');
      toast.info(`Produit non trouvé dans la base. Code: ${scannedBarcode}`, {
        description: 'Vous pouvez saisir les informations manuellement ou prendre une photo.',
        duration: 5000,
      });
    }
  };

  const handleManualSearch = async () => {
    if (!manualBarcode.trim()) return;
    await handleScan(manualBarcode.trim());
  };

  const handleContinueToForm = () => {
    if (scannedProduct) {
      setNomProduit(scannedProduct.name || '');
      setBarcode(scannedProduct.barcode);
      if (scannedProduct.imageUrl) {
        setImageUrl(scannedProduct.imageUrl);
      }
    }
    setStep('form');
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
      barcode: barcode || null,
      image_url: imageUrl,
    };

    await createMutation.mutateAsync(produitData);
    handleClose();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) handleClose();
        else onOpenChange(true);
      }}>
        <DialogContent className="sm:max-w-md">
          {/* Step: Scan */}
          {step === 'scan' && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ScanBarcode className="w-5 h-5" />
                  Scanner un produit
                </DialogTitle>
                <DialogDescription>
                  Scannez un code-barres pour rechercher automatiquement les informations
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <ScanButton 
                  onScanClick={() => setIsScannerOpen(true)}
                  className="w-full h-24 text-lg"
                />

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      ou entrez le code manuellement
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Code-barres (EAN/UPC)"
                    value={manualBarcode}
                    onChange={(e) => setManualBarcode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleManualSearch()}
                  />
                  <Button 
                    onClick={handleManualSearch}
                    disabled={isSearching || !manualBarcode.trim()}
                  >
                    {isSearching ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Rechercher'
                    )}
                  </Button>
                </div>

                {lookupError && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {lookupError}
                  </p>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={handleClose}>
                  Annuler
                </Button>
                <Button variant="ghost" onClick={() => setStep('form')}>
                  Saisie manuelle
                </Button>
              </DialogFooter>
            </>
          )}

          {/* Step: Result */}
          {step === 'result' && scannedProduct && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {scannedProduct.existsLocally ? (
                    <AlertCircle className="w-5 h-5 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  )}
                  {scannedProduct.existsLocally ? 'Produit existant' : 'Produit trouvé'}
                </DialogTitle>
                <DialogDescription>
                  {scannedProduct.existsLocally 
                    ? 'Ce produit existe déjà dans votre catalogue'
                    : 'Informations récupérées automatiquement'}
                </DialogDescription>
              </DialogHeader>

              <div className="py-4 space-y-4">
                {/* Product card */}
                <div className="flex gap-4 p-4 rounded-lg bg-muted">
                  {scannedProduct.imageUrl ? (
                    <img 
                      src={scannedProduct.imageUrl} 
                      alt={scannedProduct.name}
                      className="w-20 h-20 object-contain rounded-lg bg-white"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{scannedProduct.name || 'Sans nom'}</h3>
                    {scannedProduct.brand && (
                      <p className="text-sm text-muted-foreground">{scannedProduct.brand}</p>
                    )}
                    {scannedProduct.category && (
                      <p className="text-xs text-muted-foreground mt-1">{scannedProduct.category}</p>
                    )}
                    <Badge variant="outline" className="mt-2 text-xs">
                      {scannedProduct.barcode}
                    </Badge>
                  </div>
                </div>

                {scannedProduct.source === 'openfoodfacts' && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" />
                    Source: OpenFoodFacts
                  </p>
                )}
              </div>

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setStep('scan')}>
                  Scanner autre
                </Button>
                {!scannedProduct.existsLocally && (
                  <Button onClick={handleContinueToForm}>
                    Continuer
                  </Button>
                )}
                {scannedProduct.existsLocally && (
                  <Button onClick={handleClose}>
                    Fermer
                  </Button>
                )}
              </DialogFooter>
            </>
          )}

          {/* Step: Form */}
          {step === 'form' && (
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Nouveau produit
                </DialogTitle>
                <DialogDescription>
                  {barcode ? `Code-barres: ${barcode}` : 'Complétez les informations du produit'}
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                <div className="space-y-2">
                  <Label htmlFor="nom">Nom du produit</Label>
                  <Input
                    id="nom"
                    value={nomProduit}
                    onChange={(e) => setNomProduit(e.target.value)}
                    placeholder="Ex: Pommes Gala"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="prixAchat">Prix d'achat unitaire</Label>
                    <Input
                      id="prixAchat"
                      type="number"
                      step="0.01"
                      value={prixAchat}
                      onChange={(e) => setPrixAchat(e.target.value)}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quantite">Stock initial</Label>
                    <Input
                      id="quantite"
                      type="number"
                      min="1"
                      value={quantiteAchetee}
                      onChange={(e) => setQuantiteAchetee(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="frais">Frais du lot</Label>
                  <Input
                    id="frais"
                    type="number"
                    step="0.01"
                    value={fraisLot}
                    onChange={(e) => setFraisLot(e.target.value)}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prixVente">Prix de vente</Label>
                  <Input
                    id="prixVente"
                    type="number"
                    step="0.01"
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
                <div className="rounded-lg bg-muted p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Coût unitaire réel</span>
                    <span className="font-semibold">{formatMoney(coutReel)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Marge estimée</span>
                    <span className={cn(
                      'font-semibold',
                      margeEstimee >= 0 ? 'text-success' : 'text-danger'
                    )}>
                      {margeEstimee.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setStep('scan')}>
                  Retour
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Ajouter
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <BarcodeScanner
        isOpen={isScannerOpen}
        onScan={handleScan}
        onClose={() => setIsScannerOpen(false)}
      />
    </>
  );
};
