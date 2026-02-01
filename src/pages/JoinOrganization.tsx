import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useOrganization } from '@/hooks/useOrganization';
import { useAuth } from '@/contexts/AuthContext';
import { CheckCircle, XCircle, Loader2, TrendingUp } from 'lucide-react';

export default function JoinOrganization() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { acceptInvitation, userRole } = useOrganization();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage('Lien d\'invitation invalide');
      return;
    }

    if (!user) {
      // Rediriger vers la connexion avec le token
      navigate(`/auth?mode=employee&token=${token}`);
      return;
    }

    // Si l'utilisateur a déjà un rôle, ne pas accepter l'invitation
    if (userRole) {
      setStatus('error');
      setErrorMessage('Vous appartenez déjà à une organisation');
      return;
    }

    // Accepter l'invitation
    acceptInvitation.mutate(token, {
      onSuccess: () => {
        setStatus('success');
        setTimeout(() => navigate('/ventes'), 2000);
      },
      onError: (error: Error) => {
        setStatus('error');
        setErrorMessage(error.message);
      },
    });
  }, [token, user, userRole]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted flex flex-col items-center justify-center p-4">
      <div className="flex items-center gap-3 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <TrendingUp className="w-7 h-7" />
        </div>
        <div>
          <h1 className="font-bold text-2xl text-foreground">BilanApple</h1>
          <p className="text-sm text-muted-foreground">Gestion commerciale</p>
        </div>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>
            {status === 'loading' && 'Traitement de l\'invitation...'}
            {status === 'success' && 'Bienvenue dans l\'équipe !'}
            {status === 'error' && 'Erreur d\'invitation'}
          </CardTitle>
          <CardDescription>
            {status === 'loading' && 'Veuillez patienter'}
            {status === 'success' && 'Vous allez être redirigé...'}
            {status === 'error' && errorMessage}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          {status === 'loading' && (
            <Loader2 className="w-16 h-16 text-primary animate-spin" />
          )}
          {status === 'success' && (
            <CheckCircle className="w-16 h-16 text-success" />
          )}
          {status === 'error' && (
            <div className="text-center">
              <XCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
              <Button onClick={() => navigate('/')}>
                Retour à l'accueil
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
