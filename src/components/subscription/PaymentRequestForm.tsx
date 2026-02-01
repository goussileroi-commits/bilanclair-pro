import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Upload, CreditCard, Loader2, CheckCircle, Copy, ExternalLink, 
  Smartphone, Image as ImageIcon, X, AlertCircle
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/hooks/useOrganization';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { BUSINESS_CONTACTS, PAYMENT_APP_LINKS } from '@/lib/constants';
import { PLAN_LABELS, DURATION_OPTIONS, calculatePrice, SubscriptionPlan, PLAN_PRICES } from '@/types/subscription';
import { formatMoney } from '@/utils/formatters';
import { cn } from '@/lib/utils';

interface PaymentRequestFormProps {
  onSuccess?: () => void;
}

export function PaymentRequestForm({ onSuccess }: PaymentRequestFormProps) {
  const { user } = useAuth();
  const { organization } = useOrganization();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    userName: '',
    businessName: '',
    plan: 'pro' as SubscriptionPlan,
    duration: 1,
    paymentMethod: '' as string,
  });
  
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<'info' | 'payment' | 'receipt' | 'success'>('info');
  const [copiedNumber, setCopiedNumber] = useState(false);

  // Auto-remplir avec les données de l'organisation
  useEffect(() => {
    if (organization) {
      setFormData(prev => ({
        ...prev,
        userName: organization.owner_name || prev.userName,
        businessName: organization.name || prev.businessName,
      }));
    }
  }, [organization]);

  const totalPrice = calculatePrice(formData.plan, formData.duration);

  const handleCopyNumber = async (number: string) => {
    await navigator.clipboard.writeText(number);
    setCopiedNumber(true);
    toast.success('Numéro copié !');
    setTimeout(() => setCopiedNumber(false), 3000);
  };

  const openPaymentApp = (method: 'waa' | 'mtn' | 'moov') => {
    setFormData(prev => ({ ...prev, paymentMethod: method }));
    
    const appLinks = PAYMENT_APP_LINKS[method];
    if (!appLinks) {
      toast.error('Méthode de paiement non disponible');
      return;
    }

    // Try to open the app, fallback to Play Store
    const appWindow = window.open(appLinks.scheme, '_blank');
    
    setTimeout(() => {
      if (!appWindow || appWindow.closed) {
        window.open(appLinks.playStore, '_blank');
      }
    }, 500);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('L\'image ne doit pas dépasser 5 Mo');
      return;
    }

    setReceiptFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setReceiptPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const removeReceipt = () => {
    setReceiptFile(null);
    setReceiptPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!user || !receiptFile || !formData.paymentMethod) {
      toast.error('Veuillez compléter tous les champs et ajouter votre reçu');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Upload receipt to storage
      const fileExt = receiptFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('payment-receipts')
        .upload(fileName, receiptFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('payment-receipts')
        .getPublicUrl(fileName);

      // 2. Create payment request
      const { error: requestError } = await supabase
        .from('payment_requests')
        .insert({
          user_id: user.id,
          user_email: user.email!,
          user_name: formData.userName,
          business_name: formData.businessName,
          plan: formData.plan,
          duration_months: formData.duration,
          amount_fcfa: totalPrice,
          payment_method: formData.paymentMethod,
          receipt_url: urlData.publicUrl,
        });

      if (requestError) throw requestError;

      // 3. Create in-app notification for super admin
      await supabase.from('notification_history').insert({
        user_id: user.id, // Will be fetched by super admin through RPC
        type: 'new_payment_request',
        title: 'Nouvelle demande de paiement',
        body: `${formData.userName} a soumis un paiement de ${formatMoney(totalPrice)} pour le plan ${PLAN_LABELS[formData.plan]}`,
        data: {
          request_user_email: user.email,
          plan: formData.plan,
          duration: formData.duration,
          amount: totalPrice,
        },
      });

      // 4. Call edge function to notify super admin
      await supabase.functions.invoke('notify-payment', {
        body: {
          type: 'new_request',
          userName: formData.userName,
          userEmail: user.email,
          businessName: formData.businessName,
          plan: formData.plan,
          duration: formData.duration,
          amount: totalPrice,
          paymentMethod: formData.paymentMethod,
        },
      });

      setStep('success');
      toast.success('Demande envoyée ! Vous recevrez votre code par email après validation.');
      onSuccess?.();
    } catch (error: any) {
      console.error('Payment request error:', error);
      toast.error(error.message || 'Erreur lors de l\'envoi de la demande');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'success') {
    return (
      <Card className="border-green-500/30 bg-green-500/5">
        <CardContent className="pt-6 text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <h3 className="text-xl font-bold mb-2">Demande envoyée !</h3>
          <p className="text-muted-foreground mb-4">
            Votre demande de paiement est en cours de validation. 
            Vous recevrez votre code d'activation par email dès que le paiement sera confirmé.
          </p>
          <Badge variant="outline" className="text-lg py-2 px-4">
            {PLAN_LABELS[formData.plan]} - {formData.duration} mois
          </Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Payer mon abonnement
        </CardTitle>
        <CardDescription>
          Suivez les étapes pour activer votre abonnement
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-6">
          {['Informations', 'Paiement', 'Reçu'].map((label, i) => {
            const stepIndex = ['info', 'payment', 'receipt'].indexOf(step);
            const isActive = i === stepIndex;
            const isCompleted = i < stepIndex;
            
            return (
              <div key={label} className="flex items-center gap-2">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                  isActive && "bg-primary text-primary-foreground",
                  isCompleted && "bg-green-500 text-white",
                  !isActive && !isCompleted && "bg-muted text-muted-foreground"
                )}>
                  {isCompleted ? '✓' : i + 1}
                </div>
                <span className={cn(
                  "text-sm hidden sm:inline",
                  isActive && "font-medium",
                  !isActive && !isCompleted && "text-muted-foreground"
                )}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Step 1: User Info */}
        {step === 'info' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="userName">Votre nom</Label>
                <Input
                  id="userName"
                  placeholder="Nom complet"
                  value={formData.userName}
                  onChange={(e) => setFormData(prev => ({ ...prev, userName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessName">Nom de l'entreprise</Label>
                <Input
                  id="businessName"
                  placeholder="Nom de votre commerce"
                  value={formData.businessName}
                  onChange={(e) => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user?.email || ''} disabled className="bg-muted" />
              <p className="text-xs text-muted-foreground">
                Le code sera envoyé à cette adresse
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Plan</Label>
                <Select
                  value={formData.plan}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, plan: v as SubscriptionPlan }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pro">Pro - {formatMoney(PLAN_PRICES.pro)}/mois</SelectItem>
                    <SelectItem value="premium">Premium - {formatMoney(PLAN_PRICES.premium)}/mois</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Durée</Label>
                <Select
                  value={formData.duration.toString()}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, duration: parseInt(v) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATION_OPTIONS.map(opt => (
                      <SelectItem key={opt.months} value={opt.months.toString()}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <div className="flex items-center justify-between">
                <span className="font-medium">Total à payer</span>
                <span className="text-2xl font-bold text-primary">
                  {formatMoney(totalPrice)}
                </span>
              </div>
            </div>

            <Button 
              className="w-full" 
              size="lg"
              onClick={() => setStep('payment')}
              disabled={!formData.userName}
            >
              Continuer vers le paiement
            </Button>
          </div>
        )}

        {/* Step 2: Payment */}
        {step === 'payment' && (
          <div className="space-y-4">
            {/* WAA Number */}
            <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-blue-500 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-sm">WAA / CELTIS</p>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-lg font-bold tracking-wider">
                      {BUSINESS_CONTACTS.waa}
                    </code>
                    <Button variant="outline" size="sm" onClick={() => handleCopyNumber(BUSINESS_CONTACTS.waa)}>
                      {copiedNumber ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* MTN Number */}
            <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-sm">MTN MoMo</p>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-lg font-bold tracking-wider">
                      {BUSINESS_CONTACTS.mtnMomo}
                    </code>
                    <Button variant="outline" size="sm" onClick={() => handleCopyNumber(BUSINESS_CONTACTS.mtnMomo)}>
                      {copiedNumber ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted text-center">
              <p className="text-sm text-muted-foreground">
                Montant à envoyer: <strong className="text-primary">{formatMoney(totalPrice)}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button
                variant="outline"
                className={cn(
                  "h-20 flex-col gap-2",
                  formData.paymentMethod === 'waa' && "border-primary bg-primary/10"
                )}
                onClick={() => openPaymentApp('waa')}
              >
                <Smartphone className="w-6 h-6" />
                <span>WAA - Celtis</span>
              </Button>
              <Button
                variant="outline"
                className={cn(
                  "h-20 flex-col gap-2",
                  formData.paymentMethod === 'mtn' && "border-primary bg-primary/10"
                )}
                onClick={() => openPaymentApp('mtn')}
              >
                <Smartphone className="w-6 h-6" />
                <span>MTN MoMo</span>
              </Button>
              <Button
                variant="outline"
                className={cn(
                  "h-20 flex-col gap-2",
                  formData.paymentMethod === 'moov' && "border-primary bg-primary/10"
                )}
                onClick={() => openPaymentApp('moov')}
              >
                <Smartphone className="w-6 h-6" />
                <span>MOOV Money</span>
              </Button>
            </div>

            {formData.paymentMethod && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm">
                  Paiement via {formData.paymentMethod.toUpperCase()} sélectionné
                </span>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('info')}>
                Retour
              </Button>
              <Button 
                className="flex-1" 
                onClick={() => setStep('receipt')}
                disabled={!formData.paymentMethod}
              >
                J'ai effectué le paiement
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Receipt Upload */}
        {step === 'receipt' && (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground mb-4">
                <strong>Important:</strong> Prenez une capture d'écran ou une photo de votre reçu de paiement et téléchargez-la ci-dessous.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              {receiptPreview ? (
                <div className="relative">
                  <img
                    src={receiptPreview}
                    alt="Reçu de paiement"
                    className="w-full max-h-64 object-contain rounded-lg border"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={removeReceipt}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full h-32 border-dashed flex-col gap-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-8 h-8 text-muted-foreground" />
                  <span>Cliquez pour télécharger votre reçu</span>
                  <span className="text-xs text-muted-foreground">
                    JPG, PNG, WebP - Max 5 Mo
                  </span>
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('payment')}>
                Retour
              </Button>
              <Button 
                className="flex-1" 
                onClick={handleSubmit}
                disabled={!receiptFile || isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Envoyer ma demande
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
