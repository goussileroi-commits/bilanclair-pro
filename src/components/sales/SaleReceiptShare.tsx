import React, { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Vente } from '@/types';
import { formatMoney, formatDate, formatTime } from '@/utils/formatters';
import { Share2, MessageCircle, Printer, Download, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { WHATSAPP_PHONE } from '@/lib/constants';

interface SaleReceiptShareProps {
  vente: Vente;
  organizationName?: string;
  ownerName?: string;
  themeColor?: string;
}

export function SaleReceiptShare({ vente, organizationName, ownerName, themeColor = 'cyan' }: SaleReceiptShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  const getThemeColorHex = (color: string) => {
    const colors: Record<string, string> = {
      cyan: '#06b6d4',
      blue: '#3b82f6',
      green: '#22c55e',
      purple: '#a855f7',
      orange: '#f97316',
      red: '#ef4444',
      yellow: '#eab308',
      pink: '#ec4899',
      gray: '#6b7280',
    };
    return colors[color] || colors.cyan;
  };

  const primaryColor = getThemeColorHex(themeColor);

  // Generate receipt text for sharing
  const generateReceiptText = () => {
    const businessName = organizationName || 'Mon Commerce';
    const lines = [
      `🧾 *REÇU DE VENTE*`,
      `━━━━━━━━━━━━━━━━━━`,
      `🏪 *${businessName}*`,
      ownerName ? `👤 ${ownerName}` : '',
      `━━━━━━━━━━━━━━━━━━`,
      `📅 Date: ${formatDate(vente.date)}`,
      `🕐 Heure: ${formatTime(vente.heure)}`,
      `━━━━━━━━━━━━━━━━━━`,
      `📦 *${vente.nom_produit}*`,
      `   Quantité: ${vente.quantite_vendue}`,
      `   Prix unitaire: ${formatMoney(vente.prix_vente_unitaire)}`,
      `━━━━━━━━━━━━━━━━━━`,
      `💰 *TOTAL: ${formatMoney(vente.chiffre_affaires)}*`,
      `━━━━━━━━━━━━━━━━━━`,
      ``,
      `Merci pour votre achat ! 🙏`,
    ].filter(Boolean);
    
    return lines.join('\n');
  };

  // Share via WhatsApp
  const handleWhatsAppShare = () => {
    const text = generateReceiptText();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    toast.success('Ouverture de WhatsApp...');
    setIsOpen(false);
  };

  // Copy to clipboard
  const handleCopy = async () => {
    const text = generateReceiptText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Reçu copié dans le presse-papiers');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Impossible de copier le reçu');
    }
  };

  // Print receipt
  const handlePrint = async () => {
    if (!receiptRef.current) return;

    // Use html2canvas and jsPDF for printing
    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 150], // Receipt paper size
      });

      const imgWidth = 75;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 2.5, 5, imgWidth, imgHeight);
      pdf.autoPrint();
      window.open(pdf.output('bloburl'), '_blank');
      
      toast.success('Reçu prêt pour impression');
      setIsOpen(false);
    } catch (error) {
      console.error('Print error:', error);
      toast.error('Erreur lors de la préparation de l\'impression');
    }
  };

  // Download as image
  const handleDownload = async () => {
    if (!receiptRef.current) return;

    try {
      const html2canvas = (await import('html2canvas')).default;
      
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });

      const link = document.createElement('a');
      link.download = `recu-${vente.nom_produit}-${vente.date}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast.success('Reçu téléchargé');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Erreur lors du téléchargement');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Partager le reçu">
          <Share2 className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Partager le reçu
          </DialogTitle>
        </DialogHeader>

        {/* Receipt Preview */}
        <div 
          ref={receiptRef}
          className="bg-white border rounded-lg p-4 mx-auto"
          style={{ 
            width: '280px',
            fontFamily: 'monospace',
          }}
        >
          {/* Header */}
          <div className="text-center border-b-2 border-dashed pb-3 mb-3" style={{ borderColor: primaryColor }}>
            <h3 className="font-bold text-lg" style={{ color: primaryColor }}>
              🧾 REÇU DE VENTE
            </h3>
            <p className="font-semibold text-sm mt-1">{organizationName || 'Mon Commerce'}</p>
            {ownerName && <p className="text-xs text-gray-600">{ownerName}</p>}
          </div>

          {/* Date & Time */}
          <div className="flex justify-between text-xs text-gray-600 mb-3">
            <span>📅 {formatDate(vente.date)}</span>
            <span>🕐 {formatTime(vente.heure)}</span>
          </div>

          {/* Product Details */}
          <div className="border-t border-b border-gray-200 py-3 my-2">
            <div className="flex justify-between items-start mb-2">
              <span className="font-medium text-sm">{vente.nom_produit}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>Quantité: {vente.quantite_vendue}</span>
              <span>{formatMoney(vente.prix_vente_unitaire)} / unité</span>
            </div>
          </div>

          {/* Total */}
          <div 
            className="text-center py-3 rounded-lg mt-3"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <p className="text-xs text-gray-600 mb-1">TOTAL À PAYER</p>
            <p className="text-xl font-bold" style={{ color: primaryColor }}>
              {formatMoney(vente.chiffre_affaires)}
            </p>
          </div>

          {/* Footer */}
          <div className="text-center mt-4 text-xs text-gray-500">
            <p>Merci pour votre achat ! 🙏</p>
            <p className="mt-1">━━━━━━━━━━━━━━━━━</p>
          </div>
        </div>

        {/* Share Actions */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Button 
            onClick={handleWhatsAppShare}
            className="bg-green-600 hover:bg-green-700"
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            WhatsApp
          </Button>
          <Button 
            onClick={handleCopy}
            variant="outline"
          >
            {copied ? (
              <Check className="w-4 h-4 mr-2 text-green-600" />
            ) : (
              <Copy className="w-4 h-4 mr-2" />
            )}
            {copied ? 'Copié !' : 'Copier'}
          </Button>
          <Button 
            onClick={handleDownload}
            variant="outline"
          >
            <Download className="w-4 h-4 mr-2" />
            Image
          </Button>
          <Button 
            onClick={handlePrint}
            variant="outline"
          >
            <Printer className="w-4 h-4 mr-2" />
            Imprimer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
