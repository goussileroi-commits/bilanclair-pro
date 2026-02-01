import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Bell, BellOff, BellRing, Smartphone, AlertTriangle } from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { cn } from '@/lib/utils';

export const NotificationSettings: React.FC = () => {
  const {
    isSupported,
    isSubscribed,
    isLoading,
    permission,
    subscribe,
    unsubscribe,
    sendTestNotification,
  } = usePushNotifications();

  const handleToggle = async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  };

  if (!isSupported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellOff className="w-5 h-5 text-muted-foreground" />
            Notifications
          </CardTitle>
          <CardDescription>
            Les notifications push ne sont pas supportées sur ce navigateur.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-muted">
            <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
            <div className="text-sm">
              <p className="font-medium">Navigateur non compatible</p>
              <p className="text-muted-foreground mt-1">
                Essayez d'utiliser Chrome, Firefox, Edge ou Safari sur un appareil récent.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary" />
          Notifications Push
        </CardTitle>
        <CardDescription>
          Recevez des alertes pour les stocks bas et les ventes importantes
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Permission status */}
        {permission === 'denied' && (
          <div className="flex items-start gap-3 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertTriangle className="w-5 h-5 text-destructive mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-destructive">Notifications bloquées</p>
              <p className="text-muted-foreground mt-1">
                Les notifications ont été bloquées. Veuillez les autoriser dans les paramètres de votre navigateur.
              </p>
            </div>
          </div>
        )}

        {/* Main toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              'p-2 rounded-lg',
              isSubscribed ? 'bg-primary/10' : 'bg-muted'
            )}>
              {isSubscribed ? (
                <BellRing className="w-5 h-5 text-primary" />
              ) : (
                <BellOff className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            <div>
              <Label htmlFor="notifications" className="text-base font-medium">
                Activer les notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                {isSubscribed ? 'Vous recevrez des alertes' : 'Activez pour recevoir des alertes'}
              </p>
            </div>
          </div>
          <Switch
            id="notifications"
            checked={isSubscribed}
            onCheckedChange={handleToggle}
            disabled={isLoading || permission === 'denied'}
          />
        </div>

        {/* Notification types */}
        {isSubscribed && (
          <div className="space-y-3 pt-3 border-t">
            <p className="text-sm font-medium">Types de notifications :</p>
            <div className="grid gap-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className="p-1.5 rounded bg-warning/10">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Alertes stock bas</p>
                  <p className="text-xs text-muted-foreground">
                    Quand un produit descend sous 5 unités
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className="p-1.5 rounded bg-success/10">
                  <Smartphone className="w-4 h-4 text-success" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Ventes importantes</p>
                  <p className="text-xs text-muted-foreground">
                    Pour chaque vente enregistrée
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Test button */}
        {isSubscribed && (
          <Button
            variant="outline"
            onClick={sendTestNotification}
            className="w-full"
          >
            <Bell className="w-4 h-4 mr-2" />
            Envoyer une notification test
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
