import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/hooks/useOrganization';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, Lock, Loader2, Crown, UserCircle, ArrowLeft, Building2, User } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { logError } from '@/lib/logger';
import { BusinessTypeSelector } from '@/components/onboarding/BusinessTypeSelector';
import { BusinessType } from '@/types';

// Email super admin centralisé
const SUPER_ADMIN_EMAIL = 'goussileroi@gmail.com';

const emailSchema = z.string().email('Email invalide');
const passwordSchema = z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères');

export default function Auth() {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'admin';
  const inviteToken = searchParams.get('token');

  const { user, signIn, signUp, loading: authLoading } = useAuth();
  const { createOrganization, acceptInvitation } = useOrganization();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgName, setOrgName] = useState('Mon entreprise');
  const [ownerName, setOwnerName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('commerce_general');
  const [signupStep, setSignupStep] = useState<'credentials' | 'business'>('credentials');
  const [pendingOrgCreation, setPendingOrgCreation] = useState<{
    name: string;
    ownerName: string;
    businessType: BusinessType;
  } | null>(null);

  const isAdminMode = mode === 'admin';
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  // Effet pour créer l'organisation une fois que l'utilisateur est authentifié
  useEffect(() => {
    if (user && pendingOrgCreation && !authLoading) {
      const createOrg = async () => {
        try {
          await createOrganization.mutateAsync(pendingOrgCreation);
          toast.success('Inscription réussie! Votre compte est en plan gratuit.');
          setPendingOrgCreation(null);
          navigate('/dashboard', { replace: true });
        } catch (error) {
          logError('Auth.createOrgAfterSignup', error);
          toast.error('Erreur lors de la configuration de l\'entreprise.');
          setPendingOrgCreation(null);
        }
      };
      createOrg();
    }
  }, [user, pendingOrgCreation, authLoading, createOrganization, navigate]);

  // Redirection immédiate si connecté (sauf si création d'org en attente)
  // Pour les admins existants sans organisation, en créer une automatiquement
  useEffect(() => {
    if (user && !authLoading && !pendingOrgCreation) {
      // Vérifier si l'utilisateur a une organisation (via RPC ou query directe)
      const checkAndCreateOrg = async () => {
        try {
          const { data: existingOrg } = await import('@/integrations/supabase/client').then(m => 
            m.supabase.from('organizations').select('id').eq('admin_user_id', user.id).limit(1)
          );
          
          if (!existingOrg || existingOrg.length === 0) {
            // Admin sans organisation - en créer une automatiquement
            console.log('[Auth] Creating organization for orphan admin');
            await createOrganization.mutateAsync({
              name: 'Mon entreprise',
              ownerName: '',
              businessType: 'commerce_general'
            });
            toast.success('Votre espace entreprise a été créé automatiquement.');
          }
        } catch (err) {
          // Ignorer les erreurs - l'utilisateur peut continuer quand même
          console.error('[Auth] Error checking/creating org:', err);
        }
      };
      
      checkAndCreateOrg();
      navigate('/dashboard', { replace: true });
    }
  }, [user, authLoading, pendingOrgCreation, navigate]);

  const validateForm = (isSignUp: boolean) => {
    try {
      emailSchema.parse(email);
    } catch {
      toast.error('Veuillez entrer un email valide');
      return false;
    }
    try {
      passwordSchema.parse(password);
    } catch {
      toast.error('Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }
    if (isSignUp && password !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas');
      return false;
    }
    return true;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(false)) return;

    setIsSubmitting(true);
    const { error } = await signIn(email, password);

    if (error) {
      setIsSubmitting(false);
      toast.error(
        error.message.includes('Invalid login credentials')
          ? 'Email ou mot de passe incorrect'
          : 'Erreur de connexion'
      );
    } else {
      toast.success('Connexion réussie!');
      // Redirection gérée par useEffect
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Pour admin avec inscription en 2 étapes
    if (mode === 'admin' && signupStep === 'credentials') {
      if (!validateForm(true)) return;
      setSignupStep('business');
      return;
    }
    
    if (!validateForm(true)) return;

    setIsSubmitting(true);
    const { error } = await signUp(email, password);

    if (error) {
      setIsSubmitting(false);
      toast.error(error.message.includes('already registered') ? 'Cet email est déjà utilisé' : "Erreur d'inscription");
      return;
    }

    // Pour les admins, stocker les données pour créer l'organisation après que user soit défini
    if (mode === 'admin') {
      setPendingOrgCreation({
        name: orgName,
        ownerName,
        businessType
      });
      // L'effet useEffect ci-dessus se chargera de créer l'organisation
    } else if (inviteToken) {
      // Pour les employés avec token d'invitation
      // Attendre que l'utilisateur soit dans le contexte
      await new Promise((resolve) => setTimeout(resolve, 2000));
      try {
        await acceptInvitation.mutateAsync(inviteToken);
        toast.success('Inscription réussie!');
        navigate('/ventes', { replace: true });
      } catch (orgError) {
        logError('Auth.handleSignUp.acceptInvitation', orgError);
        toast.error('Erreur lors de l\'acceptation de l\'invitation.');
        setIsSubmitting(false);
      }
    } else {
      toast.error("Token d'invitation requis pour les employés");
      setIsSubmitting(false);
    }
  };

  // Ne pas afficher de loader bloquant
  if (authLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md animate-fade-in">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Retour
        </Button>

        <div className="flex flex-col items-center mb-8">
          <div className={`flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg ${isAdminMode ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
            {isAdminMode ? <Crown className="w-8 h-8" /> : <UserCircle className="w-8 h-8" />}
          </div>
          <h1 className="text-3xl font-bold text-foreground">BilanClair Pro</h1>
          <p className="text-muted-foreground mt-1">
            Mode {isAdminMode ? 'Administrateur' : 'Employé'}
          </p>
        </div>

        <Card className="border-border shadow-xl">
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Connexion</TabsTrigger>
              <TabsTrigger value="signup">Inscription</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn}>
                <CardHeader>
                  <CardTitle>Bienvenue</CardTitle>
                  <CardDescription>
                    Connectez-vous pour accéder à votre espace
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="signin-email" type="email" placeholder="votre@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="signin-password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10" required />
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    Se connecter
                  </Button>
                </CardFooter>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp}>
                <CardHeader>
                  <CardTitle>
                    {isAdminMode && signupStep === 'business' ? 'Votre activité' : 'Créer un compte'}
                  </CardTitle>
                  <CardDescription>
                    {isAdminMode && signupStep === 'business' 
                      ? 'Choisissez le type de votre commerce'
                      : isAdminMode 
                        ? 'Créez votre espace entreprise (plan gratuit)' 
                        : 'Rejoignez une entreprise'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Step 1: Credentials */}
                  {(signupStep === 'credentials' || !isAdminMode) && (
                    <>
                      {isAdminMode && (
                        <>
                          <div className="space-y-2">
                            <Label htmlFor="org-name" className="flex items-center gap-2">
                              <Building2 className="w-4 h-4" />
                              Nom de l'entreprise
                            </Label>
                            <Input 
                              id="org-name" 
                              placeholder="Mon entreprise" 
                              value={orgName} 
                              onChange={(e) => setOrgName(e.target.value)} 
                              required 
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="owner-name" className="flex items-center gap-2">
                              <User className="w-4 h-4" />
                              Votre nom (propriétaire)
                            </Label>
                            <Input 
                              id="owner-name" 
                              placeholder="Jean Dupont" 
                              value={ownerName} 
                              onChange={(e) => setOwnerName(e.target.value)} 
                            />
                          </div>
                        </>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="signup-email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input 
                            id="signup-email" 
                            type="email" 
                            placeholder="votre@email.com" 
                            value={email} 
                            onChange={(e) => setEmail(e.target.value)} 
                            className="pl-10" 
                            required 
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-password">Mot de passe</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input 
                            id="signup-password" 
                            type="password" 
                            placeholder="••••••••" 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            className="pl-10" 
                            required 
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-confirm">Confirmer</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input 
                            id="signup-confirm" 
                            type="password" 
                            placeholder="••••••••" 
                            value={confirmPassword} 
                            onChange={(e) => setConfirmPassword(e.target.value)} 
                            className="pl-10" 
                            required 
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Step 2: Business type (admin only) */}
                  {isAdminMode && signupStep === 'business' && (
                    <div className="space-y-4">
                      <BusinessTypeSelector
                        value={businessType}
                        onChange={setBusinessType}
                      />
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex gap-2">
                  {isAdminMode && signupStep === 'business' && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setSignupStep('credentials')}
                      className="flex-1"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Retour
                    </Button>
                  )}
                  <Button type="submit" className="flex-1" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    {isAdminMode && signupStep === 'credentials' ? 'Continuer' : 'Créer mon compte'}
                  </Button>
                </CardFooter>
              </form>
            </TabsContent>
          </Tabs>
        </Card>

        {/* Note sur le plan gratuit */}
        {isAdminMode && (
          <p className="text-xs text-muted-foreground text-center mt-4">
            Après inscription, votre compte sera en plan gratuit. 
            Contactez le propriétaire pour obtenir un code d'accès.
          </p>
        )}
      </div>
    </div>
  );
}

// Petit loader interne
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}
