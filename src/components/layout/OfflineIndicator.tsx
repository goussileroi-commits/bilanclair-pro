import React, { useEffect, useState } from 'react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { offlineStorage } from '@/lib/offlineStorage';
import { WifiOff, Cloud, RefreshCw, CheckCircle2, CloudOff, Wifi } from 'lucide-react';
import { cn } from '@/lib/utils';
import { syncService } from '@/lib/syncService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export const OfflineIndicator: React.FC = () => {
  const { isOnline, wasOffline } = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const updatePendingCount = async () => {
      const count = await offlineStorage.getPendingCount();
      setPendingCount(count);
    };

    updatePendingCount();
    
    // Update count periodically
    const interval = setInterval(updatePendingCount, 3000);
    
    // Also update when back online
    const handleBackOnline = async () => {
      setIsSyncing(true);
      // Wait for sync to complete
      setTimeout(async () => {
        await updatePendingCount();
        setIsSyncing(false);
      }, 2000);
    };
    window.addEventListener('app:back-online', handleBackOnline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('app:back-online', handleBackOnline);
    };
  }, []);

  useEffect(() => {
    if (isOnline && wasOffline && pendingCount === 0 && !isSyncing) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline, pendingCount, isSyncing]);

  const handleManualSync = async () => {
    if (isSyncing || !isOnline) return;
    
    setIsSyncing(true);
    try {
      await syncService.syncPendingOperations();
      const count = await offlineStorage.getPendingCount();
      setPendingCount(count);
      if (count === 0) {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Don't show anything if online and no pending operations and no success
  if (isOnline && pendingCount === 0 && !showSuccess && !isSyncing) {
    return null;
  }

  return (
    <>
      {/* Main indicator pill */}
      <div
        onClick={() => pendingCount > 0 && setIsExpanded(!isExpanded)}
        className={cn(
          'fixed bottom-20 left-1/2 -translate-x-1/2 z-50',
          'px-4 py-2.5 rounded-2xl shadow-lg',
          'flex items-center gap-2 text-sm font-medium',
          'transition-all duration-300 animate-fade-in cursor-pointer',
          'backdrop-blur-sm border',
          !isOnline && 'bg-red-500/90 text-white border-red-600',
          isOnline && pendingCount > 0 && !isSyncing && 'bg-amber-500/90 text-white border-amber-600',
          isOnline && isSyncing && 'bg-blue-500/90 text-white border-blue-600',
          showSuccess && 'bg-emerald-500/90 text-white border-emerald-600'
        )}
      >
        {/* Offline state */}
        {!isOnline && (
          <>
            <WifiOff className="w-4 h-4 animate-pulse" />
            <span>Mode hors ligne</span>
            {pendingCount > 0 && (
              <Badge variant="secondary" className="bg-white/20 text-white border-none text-xs">
                {pendingCount} en attente
              </Badge>
            )}
          </>
        )}

        {/* Syncing state */}
        {isOnline && isSyncing && (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Synchronisation...</span>
          </>
        )}

        {/* Pending changes state */}
        {isOnline && pendingCount > 0 && !isSyncing && !showSuccess && (
          <>
            <CloudOff className="w-4 h-4" />
            <span>{pendingCount} opération{pendingCount > 1 ? 's' : ''} en attente</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 hover:bg-white/20 text-white"
              onClick={(e) => {
                e.stopPropagation();
                handleManualSync();
              }}
              disabled={isSyncing}
            >
              <RefreshCw className="w-3 h-3" />
            </Button>
          </>
        )}

        {/* Success state */}
        {showSuccess && !isSyncing && (
          <>
            <CheckCircle2 className="w-4 h-4" />
            <span>Tout est synchronisé !</span>
          </>
        )}
      </div>

      {/* Expanded details panel */}
      {isExpanded && pendingCount > 0 && !isSyncing && (
        <div
          className={cn(
            'fixed bottom-36 left-1/2 -translate-x-1/2 z-50',
            'w-[90%] max-w-sm p-4 rounded-xl shadow-xl',
            'bg-card border animate-fade-in'
          )}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-emerald-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
              <span className="font-medium">
                {isOnline ? 'En ligne' : 'Hors ligne'}
              </span>
            </div>
            <Button
              size="sm"
              onClick={handleManualSync}
              disabled={!isOnline || isSyncing}
            >
              <RefreshCw className={cn('w-4 h-4 mr-2', isSyncing && 'animate-spin')} />
              Synchroniser
            </Button>
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Opérations en attente</span>
              <Badge variant="outline">{pendingCount}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {isOnline
                ? 'Appuyez sur "Synchroniser" pour envoyer les modifications au serveur.'
                : 'Les modifications seront synchronisées automatiquement quand la connexion sera rétablie.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
