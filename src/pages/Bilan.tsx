import { useState, useMemo, useRef } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BarChart3, TrendingUp, TrendingDown, Download, Calendar, DollarSign, FileText, Loader2 } from 'lucide-react';
import { useSales, useExpenses, useProducts } from '@/hooks/useOrganizationData';
import { useOrganization } from '@/hooks/useOrganization';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureGate, LockedFeatureBanner } from '@/components/subscription/FeatureGate';
import { formatMoney, formatDate } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';
import { BilanPDF } from '@/components/pdf/BilanPDF';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';

function BilanContent() {
  const { data: ventes } = useSales();
  const { data: frais } = useExpenses();
  const { data: produits } = useProducts();
  const { organization } = useOrganization();
  const { themeColor } = useTheme();
  const pdfRef = useRef<HTMLDivElement>(null);
  
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));
  const [isPDFDialogOpen, setIsPDFDialogOpen] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [pdfType, setPdfType] = useState<'journalier' | 'mensuel' | 'annuel'>('mensuel');

  const today = new Date().toISOString().split('T')[0];

  // Bilan journalier
  const bilanJournalier = useMemo(() => {
    const ventesJour = ventes.filter(v => v.date === today);
    const fraisJour = frais.filter(f => f.date === today);
    
    const ca = ventesJour.reduce((sum, v) => sum + v.chiffre_affaires, 0);
    const beneficeBrut = ventesJour.reduce((sum, v) => sum + v.benefice_ligne, 0);
    const totalFrais = fraisJour.reduce((sum, f) => sum + f.montant, 0);
    
    return {
      chiffreAffaires: ca,
      beneficeBrut,
      totalFrais,
      beneficeNet: beneficeBrut - totalFrais,
      nombreVentes: ventesJour.length,
      ventes: ventesJour,
    };
  }, [ventes, frais, today]);

  // Bilan mensuel
  const bilanMensuel = useMemo(() => {
    const [year, month] = selectedMonth.split('-');
    const ventesMonth = ventes.filter(v => {
      const [vYear, vMonth] = v.date.split('-');
      return vYear === year && vMonth === month;
    });
    const fraisMonth = frais.filter(f => {
      const [fYear, fMonth] = f.date.split('-');
      return fYear === year && fMonth === month;
    });
    
    const ca = ventesMonth.reduce((sum, v) => sum + v.chiffre_affaires, 0);
    const beneficeBrut = ventesMonth.reduce((sum, v) => sum + v.benefice_ligne, 0);
    const totalFrais = fraisMonth.reduce((sum, f) => sum + f.montant, 0);
    
    return {
      chiffreAffaires: ca,
      beneficeBrut,
      totalFrais,
      beneficeNet: beneficeBrut - totalFrais,
      nombreVentes: ventesMonth.length,
      ventes: ventesMonth,
    };
  }, [ventes, frais, selectedMonth]);

  // Bilan annuel
  const bilanAnnuel = useMemo(() => {
    const ventesYear = ventes.filter(v => v.date.startsWith(selectedYear));
    const fraisYear = frais.filter(f => f.date.startsWith(selectedYear));
    
    const ca = ventesYear.reduce((sum, v) => sum + v.chiffre_affaires, 0);
    const beneficeBrut = ventesYear.reduce((sum, v) => sum + v.benefice_ligne, 0);
    const totalFrais = fraisYear.reduce((sum, f) => sum + f.montant, 0);
    
    // Calcul par mois
    const parMois: { [key: string]: { ca: number; benefice: number } } = {};
    ventesYear.forEach(v => {
      const month = v.date.slice(0, 7);
      if (!parMois[month]) parMois[month] = { ca: 0, benefice: 0 };
      parMois[month].ca += v.chiffre_affaires;
      parMois[month].benefice += v.benefice_ligne;
    });
    
    return {
      chiffreAffaires: ca,
      beneficeBrut,
      totalFrais,
      beneficeNet: beneficeBrut - totalFrais,
      nombreVentes: ventesYear.length,
      ventes: ventesYear,
      parMois,
    };
  }, [ventes, frais, selectedYear]);

  // Génération des options de mois
  const monthOptions = useMemo(() => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      options.push({ value, label });
    }
    return options;
  }, []);

  const getPeriodeLabel = () => {
    switch (pdfType) {
      case 'journalier':
        return formatDate(today);
      case 'mensuel':
        const [year, month] = selectedMonth.split('-');
        return new Date(parseInt(year), parseInt(month) - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      case 'annuel':
        return selectedYear;
    }
  };

  const getCurrentBilan = () => {
    switch (pdfType) {
      case 'journalier':
        return bilanJournalier;
      case 'mensuel':
        return bilanMensuel;
      case 'annuel':
        return bilanAnnuel;
    }
  };

  // Génération PDF
  const handleDownloadPDF = async (type: 'journalier' | 'mensuel' | 'annuel') => {
    setPdfType(type);
    setIsPDFDialogOpen(true);
  };

  const generatePDF = async () => {
    if (!pdfRef.current) return;
    
    setIsGeneratingPDF(true);
    try {
      // Dimensions A4 optimisées pour mobile
      const pdfWidth = 210; // A4 width in mm
      const pdfHeight = 297; // A4 height in mm
      
      // Capturer le contenu avec une résolution adaptée
      const canvas = await html2canvas(pdfRef.current, {
        scale: 2, // Bonne qualité sans être trop lourd
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        // Forcer une largeur fixe pour le rendu cohérent
        windowWidth: 794, // 210mm en pixels à 96dpi
        onclone: (clonedDoc) => {
          // S'assurer que le contenu cloné a les bonnes dimensions
          const element = clonedDoc.getElementById('bilan-pdf');
          if (element) {
            element.style.width = '210mm';
            element.style.padding = '15mm';
          }
        }
      });
      
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });
      
      // Marges en mm
      const marginX = 5;
      const marginY = 5;
      const contentWidth = pdfWidth - (marginX * 2);
      const imgHeight = (canvas.height * contentWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = marginY;
      let pageNumber = 1;

      // Première page
      pdf.addImage(imgData, 'JPEG', marginX, position, contentWidth, imgHeight);
      heightLeft -= (pdfHeight - marginY * 2);

      // Pages supplémentaires si nécessaire
      while (heightLeft > 0) {
        position = -(pageNumber * (pdfHeight - marginY * 2)) + marginY;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', marginX, position, contentWidth, imgHeight);
        heightLeft -= (pdfHeight - marginY * 2);
        pageNumber++;
      }

      // Générer le nom du fichier
      const sanitizedPeriode = getPeriodeLabel().replace(/\s+/g, '-').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const filename = `bilan-${pdfType}-${sanitizedPeriode}.pdf`;
      
      pdf.save(filename);
      toast.success('PDF téléchargé avec succès !');
      setIsPDFDialogOpen(false);
    } catch (error) {
      logError('Bilan.generatePDF', error);
      toast.error('Erreur lors de la génération du PDF');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    trend,
    className 
  }: { 
    title: string; 
    value: string; 
    icon: any; 
    trend?: 'up' | 'down' | 'neutral';
    className?: string;
  }) => (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            'p-2 rounded-lg',
            trend === 'up' ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' :
            trend === 'down' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
            'bg-primary/10 text-primary'
          )}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className={cn(
              'text-xl font-bold',
              trend === 'up' ? 'text-success' :
              trend === 'down' ? 'text-danger' :
              'text-foreground'
            )}>
              {value}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const bilan = getCurrentBilan();

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Bilan"
        description="Suivez vos performances commerciales"
      />

      <Tabs defaultValue="journalier" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="journalier">Jour</TabsTrigger>
          <TabsTrigger value="mensuel">Mois</TabsTrigger>
          <TabsTrigger value="annuel">Année</TabsTrigger>
        </TabsList>

        {/* Bilan Journalier */}
        <TabsContent value="journalier" className="space-y-6">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  <CardTitle>Aujourd'hui</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={() => handleDownloadPDF('journalier')}>
                  <FileText className="w-4 h-4 mr-2" />
                  PDF
                </Button>
              </div>
              <CardDescription>{formatDate(today)}</CardDescription>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <StatCard
              title="Chiffre d'affaires"
              value={formatMoney(bilanJournalier.chiffreAffaires)}
              icon={DollarSign}
              trend="neutral"
            />
            <StatCard
              title="Nombre de ventes"
              value={String(bilanJournalier.nombreVentes)}
              icon={BarChart3}
              trend="neutral"
            />
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Bénéfice brut</span>
                  <span className="font-medium">{formatMoney(bilanJournalier.beneficeBrut)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Frais du jour</span>
                  <span className="font-medium text-danger">- {formatMoney(bilanJournalier.totalFrais)}</span>
                </div>
                <div className="border-t border-border pt-4">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-lg">Bénéfice net</span>
                    <span className={cn(
                      'text-2xl font-bold',
                      bilanJournalier.beneficeNet >= 0 ? 'text-success' : 'text-danger'
                    )}>
                      {bilanJournalier.beneficeNet >= 0 ? '+' : ''}{formatMoney(bilanJournalier.beneficeNet)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bilan Mensuel */}
        <TabsContent value="mensuel" className="space-y-6">
          <div className="flex items-center gap-4">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => handleDownloadPDF('mensuel')}>
              <Download className="w-4 h-4 mr-2" />
              Télécharger PDF
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <StatCard
              title="Chiffre d'affaires"
              value={formatMoney(bilanMensuel.chiffreAffaires)}
              icon={DollarSign}
              trend="neutral"
            />
            <StatCard
              title="Nombre de ventes"
              value={String(bilanMensuel.nombreVentes)}
              icon={BarChart3}
              trend="neutral"
            />
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Bénéfice brut</span>
                  <span className="font-medium">{formatMoney(bilanMensuel.beneficeBrut)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total frais</span>
                  <span className="font-medium text-danger">- {formatMoney(bilanMensuel.totalFrais)}</span>
                </div>
                <div className="border-t border-border pt-4">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-lg">Bénéfice net</span>
                    <span className={cn(
                      'text-2xl font-bold',
                      bilanMensuel.beneficeNet >= 0 ? 'text-success' : 'text-danger'
                    )}>
                      {bilanMensuel.beneficeNet >= 0 ? '+' : ''}{formatMoney(bilanMensuel.beneficeNet)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bilan Annuel */}
        <TabsContent value="annuel" className="space-y-6">
          <div className="flex items-center gap-4">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[0, 1, 2].map(i => {
                  const year = String(new Date().getFullYear() - i);
                  return (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => handleDownloadPDF('annuel')}>
              <Download className="w-4 h-4 mr-2" />
              Télécharger PDF
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <StatCard
              title="Chiffre d'affaires"
              value={formatMoney(bilanAnnuel.chiffreAffaires)}
              icon={DollarSign}
              trend="neutral"
            />
            <StatCard
              title="Bénéfice net"
              value={formatMoney(bilanAnnuel.beneficeNet)}
              icon={bilanAnnuel.beneficeNet >= 0 ? TrendingUp : TrendingDown}
              trend={bilanAnnuel.beneficeNet >= 0 ? 'up' : 'down'}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Évolution mensuelle</CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(bilanAnnuel.parMois).length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  Aucune donnée pour cette année
                </p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(bilanAnnuel.parMois)
                    .sort((a, b) => b[0].localeCompare(a[0]))
                    .map(([month, data]) => {
                      const date = new Date(month + '-01');
                      const label = date.toLocaleDateString('fr-FR', { month: 'short' });
                      
                      return (
                        <div key={month} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                          <span className="font-medium capitalize">{label}</span>
                          <div className="text-right">
                            <div className="text-sm text-muted-foreground">
                              CA: {formatMoney(data.ca)}
                            </div>
                            <div className={cn(
                              'font-semibold',
                              data.benefice >= 0 ? 'text-success' : 'text-danger'
                            )}>
                              {data.benefice >= 0 ? '+' : ''}{formatMoney(data.benefice)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog pour prévisualisation et génération PDF */}
      <Dialog open={isPDFDialogOpen} onOpenChange={setIsPDFDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Aperçu du bilan</span>
              <Button onClick={generatePDF} disabled={isGeneratingPDF}>
                {isGeneratingPDF ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Génération...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Télécharger PDF
                  </>
                )}
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          <div className="border rounded-lg overflow-x-auto bg-white">
            <div className="min-w-[600px]">
              <BilanPDF
                ref={pdfRef}
                type={pdfType}
                periode={getPeriodeLabel()}
                ventes={bilan.ventes}
                chiffreAffaires={bilan.chiffreAffaires}
                beneficeBrut={bilan.beneficeBrut}
                totalFrais={bilan.totalFrais}
                beneficeNet={bilan.beneficeNet}
                themeColor={themeColor}
                organizationName={organization?.name}
                ownerName={organization?.owner_name || undefined}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Wrapper avec FeatureGate - Bilan basique gratuit pour Pro, avancé pour Premium
export default function Bilan() {
  const { hasAccess, isPremium } = useFeatureAccess();
  
  // Le bilan de base est accessible aux Pro, mais PDF et avancé seulement Premium
  return (
    <FeatureGate feature="basic_stats">
      <>
        {!isPremium && (
          <div className="mb-4">
            <LockedFeatureBanner feature="pdf_export" />
          </div>
        )}
        <BilanContent />
      </>
    </FeatureGate>
  );
}
