import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Key, Loader2, CheckCircle, Sparkles } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { WhatsAppContactButton } from './WhatsAppContactButton';

interface AccessCodeInputProps {
  onSuccess?: () => void;
}

export function AccessCodeInput({ onSuccess }: AccessCodeInputProps) {
  const [code, setCode] = useState('');
  const { validateCode, subscription } = useSubscription();

  // Formater le code en majuscules avec tiret automatique
  const handleCodeChange = (value: string) => {
    // Enlever tous les caractères non alphanumériques sauf le tiret
    let cleaned = value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    
    // Si l'utilisateur tape, ajouter un tiret après 4 caractères
    if (cleaned.length === 4 && !cleaned.includes('-') && value.length > code.length) {
      cleaned = cleaned + '-';
    }
    
    // Limiter à 9 caractères (XXXX-XXXX)
    if (cleaned.length <= 9) {
      setCode(cleaned);
    }
  };

  const handleSubmit = async () => {
    // Enlever le tiret pour la validation
    const cleanCode = code.replace('-', '');
    if (cleanCode.length !== 8) return;
    
    try {
      await validateCode.mutateAsync(cleanCode);
      setCode('');
      onSuccess?.();
    } catch (error) {
      // Error handled by mutation
    }
  };

  const cleanCodeLength = code.replace('-', '').length;
  const isValidLength = cleanCodeLength === 8;

  // Si l'utilisateur a déjà un plan actif (non free), afficher un message différent
  const hasActivePlan = subscription?.plan && subscription.plan !== 'free' && !subscription.is_expired;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="text-center pb-2">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="p-2 rounded-full bg-primary/10">
            <Key className="w-5 h-5 text-primary" />
          </div>
          {hasActivePlan && <Sparkles className="w-4 h-4 text-amber-500" />}
        </div>
        <CardTitle className="text-lg">
          {hasActivePlan ? 'Prolonger mon abonnement' : 'Activer un code d\'accès'}
        </CardTitle>
        <CardDescription>
          {hasActivePlan 
            ? 'Entrez un nouveau code pour prolonger votre abonnement'
            : 'Saisissez le code à 8 caractères reçu après paiement'
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-4">
        {/* Input de code stylisé */}
        <div className="w-full max-w-xs">
          <Input
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            placeholder="XXXX-XXXX"
            className="text-center text-xl font-mono tracking-widest uppercase h-14 border-2 focus:border-primary"
            maxLength={9}
          />
          <p className="text-xs text-muted-foreground text-center mt-2">
            Format: 8 caractères (ex: AB12-CD34)
          </p>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={!isValidLength || validateCode.isPending}
          className="w-full max-w-xs"
          size="lg"
        >
          {validateCode.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Vérification...
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 mr-2" />
              Activer le code
            </>
          )}
        </Button>

        {/* Séparateur */}
        <div className="flex items-center w-full max-w-xs gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">ou</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Bouton WhatsApp */}
        <WhatsAppContactButton className="w-full max-w-xs" />
      </CardContent>
    </Card>
  );
}
