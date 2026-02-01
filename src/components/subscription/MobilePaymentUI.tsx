import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Phone, Copy, Check, ExternalLink, MessageCircle, 
  CreditCard, Smartphone, AlertCircle, ArrowRight
} from 'lucide-react';
import { BUSINESS_CONTACTS, PAYMENT_APP_LINKS, getWhatsAppUrl, WHATSAPP_MESSAGES } from '@/lib/constants';
import { PLAN_LABELS, PLAN_PRICES, DURATION_OPTIONS, calculatePrice, SubscriptionPlan } from '@/types/subscription';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface MobilePaymentUIProps {
  selectedPlan?: SubscriptionPlan;
  selectedDuration?: number;
  onPlanSelect?: (plan: SubscriptionPlan) => void;
  onDurationSelect?: (days: number) => void;
}

export function MobilePaymentUI({ 
  selectedPlan = 'pro', 
  selectedDuration = 30,
  onPlanSelect,
  onDurationSelect 
}: MobilePaymentUIProps) {
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<'select' | 'pay' | 'confirm'>('select');

  const totalPrice = calculatePrice(selectedPlan, selectedDuration);

  const copyNumber = (number: string, label: string) => {
    const cleanNumber = number.replace(/[^\d+]/g, '');
    navigator.clipboard.writeText(cleanNumber);
    setCopiedNumber(number);
    toast.success(`Numéro ${label} copié !`);
    setTimeout(() => setCopiedNumber(null), 2000);
  };

  const openPaymentApp = (type: 'waa' | 'mtn') => {
    const link = PAYMENT_APP_LINKS[type];
    if (!link) return;

    // Tenter d'ouvrir l'app via le scheme
    window.location.href = link.scheme;
    
    // Si ça ne marche pas après 1.5 secondes, ouvrir le Play Store
    setTimeout(() => {
      window.open(link.playStore, '_blank');
    }, 1500);
  };

  const contactWhatsApp = () => {
    const message = WHATSAPP_MESSAGES.paymentReceipt(
      PLAN_LABELS[selectedPlan],
      totalPrice.toLocaleString()
    );
    window.open(getWhatsAppUrl(message), '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Étapes de progression */}
      <div className="flex items-center justify-center gap-2 text-sm">
        <Badge 
          variant={currentStep === 'select' ? 'default' : 'secondary'}
          className="cursor-pointer"
          onClick={() => setCurrentStep('select')}
        >
          1. Choisir
        </Badge>
        <ArrowRight className="w-4 h-4 text-muted-foreground" />
        <Badge 
          variant={currentStep === 'pay' ? 'default' : 'secondary'}
          className="cursor-pointer"
          onClick={() => currentStep !== 'select' && setCurrentStep('pay')}
        >
          2. Payer
        </Badge>
        <ArrowRight className="w-4 h-4 text-muted-foreground" />
        <Badge 
          variant={currentStep === 'confirm' ? 'default' : 'secondary'}
          className="cursor-pointer"
          onClick={() => currentStep === 'confirm' && setCurrentStep('confirm')}
        >
          3. Confirmer
        </Badge>
      </div>

      {/* Étape 1: Sélection */}
      {currentStep === 'select' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Choisir votre plan
            </CardTitle>
            <CardDescription>
              Sélectionnez le plan et la durée qui vous conviennent
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Plans - uniquement Pro et Premium */}
            <div className="grid grid-cols-2 gap-3">
              {(['pro', 'premium'] as SubscriptionPlan[]).map((plan) => (
                <button
                  key={plan}
                  onClick={() => onPlanSelect?.(plan)}
                  className={cn(
                    'p-4 rounded-lg border-2 text-center transition-all',
                    selectedPlan === plan 
                      ? 'border-primary bg-primary/10' 
                      : 'border-border hover:border-primary/50',
                    plan === 'premium' && 'relative overflow-hidden'
                  )}
                >
                  {plan === 'premium' && (
                    <span className="absolute top-1 right-1 text-[10px] bg-purple-600 text-white px-1.5 py-0.5 rounded">
                      + IA
                    </span>
                  )}
                  <p className="font-bold text-lg">{PLAN_LABELS[plan]}</p>
                  <p className="text-primary font-semibold">
                    {PLAN_PRICES[plan].toLocaleString()} F/mois
                  </p>
                </button>
              ))}
            </div>

            {/* Durées - 1, 3, 6 mois, 1 an */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => onDurationSelect?.(opt.value)}
                  className={cn(
                    'p-3 rounded-lg border-2 text-center transition-all',
                    selectedDuration === opt.value 
                      ? 'border-primary bg-primary/10' 
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <p className="font-bold">{opt.label}</p>
                </button>
              ))}
            </div>

            {/* Total */}
            <div className="bg-primary/10 p-4 rounded-lg text-center">
              <p className="text-sm text-muted-foreground">Montant à payer</p>
              <p className="text-3xl font-bold text-primary">
                {totalPrice.toLocaleString()} FCFA
              </p>
              <p className="text-xs text-muted-foreground">
                Plan {PLAN_LABELS[selectedPlan]} • {DURATION_OPTIONS.find(d => d.value === selectedDuration)?.label}
              </p>
            </div>

            <Button 
              onClick={() => setCurrentStep('pay')} 
              className="w-full"
              size="lg"
            >
              Continuer vers le paiement
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Étape 2: Paiement */}
      {currentStep === 'pay' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              Effectuer le paiement
            </CardTitle>
            <CardDescription>
              Envoyez <span className="font-bold text-primary">{totalPrice.toLocaleString()} FCFA</span> via l'une des méthodes suivantes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Numéros de paiement officiels */}
            <div className="space-y-3">
              {/* WAA Number */}
              <div className="bg-blue-500/10 border border-blue-500/30 p-3 rounded-lg">
                <div className="flex items-center gap-2 text-blue-600 mb-1">
                  <Phone className="w-4 h-4" />
                  <span className="font-medium text-sm">WAA / CELTIS</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-mono font-bold">{BUSINESS_CONTACTS.waa}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyNumber(BUSINESS_CONTACTS.waa, 'WAA')}
                  >
                    {copiedNumber === BUSINESS_CONTACTS.waa ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* MTN Number */}
              <div className="bg-yellow-500/10 border border-yellow-500/30 p-3 rounded-lg">
                <div className="flex items-center gap-2 text-yellow-600 mb-1">
                  <Phone className="w-4 h-4" />
                  <span className="font-medium text-sm">MTN MoMo</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-mono font-bold">{BUSINESS_CONTACTS.mtnMomo}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyNumber(BUSINESS_CONTACTS.mtnMomo, 'MTN')}
                  >
                    {copiedNumber === BUSINESS_CONTACTS.mtnMomo ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <Tabs defaultValue="waa" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="waa" className="text-xs">WAA (Wave)</TabsTrigger>
                <TabsTrigger value="mtn" className="text-xs">MTN MoMo</TabsTrigger>
                <TabsTrigger value="moov" className="text-xs">MOOV</TabsTrigger>
              </TabsList>

              <TabsContent value="waa" className="space-y-3 mt-3">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    <span className="font-mono">{BUSINESS_CONTACTS.waa}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyNumber(BUSINESS_CONTACTS.waa, 'WAA')}
                  >
                    {copiedNumber === BUSINESS_CONTACTS.waa ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={() => openPaymentApp('waa')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Ouvrir Wave
                </Button>
              </TabsContent>

              <TabsContent value="mtn" className="space-y-3 mt-3">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    <span className="font-mono">{BUSINESS_CONTACTS.mtnMomo}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyNumber(BUSINESS_CONTACTS.mtnMomo, 'MTN')}
                  >
                    {copiedNumber === BUSINESS_CONTACTS.mtnMomo ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <Button 
                  className="w-full bg-yellow-500 hover:bg-yellow-600 text-black"
                  onClick={() => openPaymentApp('mtn')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Ouvrir MTN MoMo
                </Button>
              </TabsContent>

              <TabsContent value="moov" className="space-y-3 mt-3">
                <div className="p-4 bg-muted/50 rounded-lg text-center">
                  <p className="text-muted-foreground text-sm">
                    MOOV Money sera bientôt disponible
                  </p>
                </div>
                <Button className="w-full" disabled>
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Bientôt disponible
                </Button>
              </TabsContent>
            </Tabs>

            <Button 
              onClick={() => setCurrentStep('confirm')} 
              className="w-full"
              variant="outline"
              size="lg"
            >
              J'ai effectué le paiement
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Étape 3: Confirmation */}
      {currentStep === 'confirm' && (
        <Card className="border-green-500/30 bg-green-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-600">
              <MessageCircle className="w-5 h-5" />
              Confirmer votre paiement
            </CardTitle>
            <CardDescription>
              Envoyez-nous une capture de votre reçu de paiement via WhatsApp
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-lg text-sm space-y-2">
              <p><strong>Plan:</strong> {PLAN_LABELS[selectedPlan]}</p>
              <p><strong>Durée:</strong> {DURATION_OPTIONS.find(d => d.value === selectedDuration)?.label}</p>
              <p><strong>Montant:</strong> {totalPrice.toLocaleString()} FCFA</p>
            </div>

            <Button 
              onClick={contactWhatsApp}
              className="w-full bg-green-600 hover:bg-green-700"
              size="lg"
            >
              <MessageCircle className="w-5 h-5 mr-2" />
              Contacter l'entreprise via WhatsApp
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              Vous recevrez votre code d'accès après confirmation du paiement
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
