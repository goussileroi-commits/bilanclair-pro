import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Download, Smartphone, Monitor, CheckCircle2, WifiOff, Database, Bell, Share, Plus, RefreshCw } from 'lucide-react';
import { useSyncStatus } from '@/hooks/useSyncStatus';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function Install() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const { isOnline, pendingCount, hasPendingChanges, triggerSync, isSyncing } = useSyncStatus();

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Check device type
    const userAgent = navigator.userAgent.toLowerCase();
    const isIOSDevice = /ipad|iphone|ipod/.test(userAgent) && !(window as any).MSStream;
    const isAndroidDevice = /android/.test(userAgent);
    setIsIOS(isIOSDevice);
    setIsAndroid(isAndroidDevice);

    // Listen for install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Listen for app installed
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setIsInstalled(true);
    }

    setDeferredPrompt(null);
  };

  const features = [
    {
      icon: WifiOff,
      title: 'Fonctionne hors ligne',
      description: 'Accédez à vos données et enregistrez des ventes même sans connexion internet',
    },
    {
      icon: Database,
      title: 'Synchronisation automatique',
      description: 'Vos données se synchronisent automatiquement dès que vous êtes en ligne',
    },
    {
      icon: Bell,
      title: 'Notifications push',
      description: 'Recevez des alertes pour le stock bas et les ventes importantes',
    },
    {
      icon: Smartphone,
      title: 'Expérience native',
      description: 'Interface optimisée pour mobile avec lancement plein écran',
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Installer l'application"
        description="Installez BilanClair Pro sur votre appareil pour un accès rapide"
      />

      {/* Status card */}
      <Card className={isOnline ? 'border-primary/20' : 'border-amber-500/50 bg-amber-500/5'}>
        <CardContent className="py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${isOnline ? 'bg-primary/10' : 'bg-amber-500/10'}`}>
                {isOnline ? (
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                ) : (
                  <WifiOff className="w-5 h-5 text-amber-500" />
                )}
              </div>
              <div>
                <p className="font-medium">
                  {isOnline ? 'Connecté' : 'Mode hors ligne'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {hasPendingChanges 
                    ? `${pendingCount} opérations en attente de synchronisation`
                    : 'Toutes les données sont synchronisées'}
                </p>
              </div>
            </div>
            {hasPendingChanges && isOnline && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => triggerSync()}
                disabled={isSyncing}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                Synchroniser
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {isInstalled ? (
        <Card className="border-green-500/50 bg-green-500/5">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="p-4 rounded-full bg-green-500/10">
                <CheckCircle2 className="w-12 h-12 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-green-600">Application installée !</h3>
                <p className="text-muted-foreground mt-1">
                  BilanClair Pro est maintenant disponible sur votre écran d'accueil.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Install Button */}
          <Card className="border-primary/30">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Download className="w-5 h-5 text-primary" />
                  Installer maintenant
                </CardTitle>
                <Badge variant="secondary">PWA</Badge>
              </div>
              <CardDescription>
                Ajoutez BilanClair Pro à votre écran d'accueil
              </CardDescription>
            </CardHeader>
            <CardContent>
              {deferredPrompt ? (
                <Button onClick={handleInstall} size="lg" className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Installer l'application
                </Button>
              ) : isIOS ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <Smartphone className="w-5 h-5 text-blue-500" />
                    <span className="font-medium text-sm">Instructions pour iPhone / iPad</span>
                  </div>
                  <ol className="space-y-3 text-sm">
                    <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">1</span>
                      <div>
                        <p className="font-medium">Ouvrez le menu Partager</p>
                        <p className="text-muted-foreground flex items-center gap-1 mt-1">
                          Appuyez sur <Share className="w-4 h-4" /> en bas de Safari
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
                      <div>
                        <p className="font-medium">Sélectionnez "Sur l'écran d'accueil"</p>
                        <p className="text-muted-foreground flex items-center gap-1 mt-1">
                          Faites défiler et appuyez sur <Plus className="w-4 h-4" /> Sur l'écran d'accueil
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">3</span>
                      <div>
                        <p className="font-medium">Confirmez l'installation</p>
                        <p className="text-muted-foreground mt-1">Appuyez sur "Ajouter" en haut à droite</p>
                      </div>
                    </li>
                  </ol>
                </div>
              ) : isAndroid ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                    <Smartphone className="w-5 h-5 text-green-600" />
                    <span className="font-medium text-sm">Instructions pour Android</span>
                  </div>
                  <ol className="space-y-3 text-sm">
                    <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">1</span>
                      <div>
                        <p className="font-medium">Ouvrez le menu du navigateur</p>
                        <p className="text-muted-foreground mt-1">Appuyez sur ⋮ (trois points) en haut à droite</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
                      <div>
                        <p className="font-medium">Installer l'application</p>
                        <p className="text-muted-foreground mt-1">Appuyez sur "Installer l'application" ou "Ajouter à l'écran d'accueil"</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">3</span>
                      <div>
                        <p className="font-medium">Confirmez</p>
                        <p className="text-muted-foreground mt-1">Appuyez sur "Installer" dans la popup</p>
                      </div>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-muted border">
                    <Monitor className="w-5 h-5 text-muted-foreground" />
                    <span className="font-medium text-sm">Instructions pour ordinateur</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Cliquez sur l'icône d'installation dans la barre d'adresse de votre navigateur (à droite de l'URL).
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Features */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Pourquoi installer ?</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {features.map((feature) => (
                <Card key={feature.title} className="hover:border-primary/30 transition-colors">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                        <feature.icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h4 className="font-medium">{feature.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
