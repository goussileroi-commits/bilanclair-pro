import { useState, useEffect, useCallback } from 'react';
import { offlineStorage } from '@/lib/offlineStorage';
import { syncService } from '@/lib/syncService';
import { useOnlineStatus } from './useOnlineStatus';

export const useSyncStatus = () => {
  const { isOnline } = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await offlineStorage.getPendingCount();
      setPendingCount(count);
    } catch (error) {
      console.error('[useSyncStatus] Error getting pending count:', error);
    }
  }, []);

  // Refresh pending count periodically
  useEffect(() => {
    refreshPendingCount();
    const interval = setInterval(refreshPendingCount, 5000);
    return () => clearInterval(interval);
  }, [refreshPendingCount]);

  // Manual sync trigger
  const triggerSync = useCallback(async () => {
    if (!isOnline || isSyncing) return;
    
    setIsSyncing(true);
    try {
      const result = await syncService.syncPendingOperations();
      setLastSyncTime(new Date());
      await refreshPendingCount();
      return result;
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, isSyncing, refreshPendingCount]);

  // Listen for sync completion
  useEffect(() => {
    const handleBackOnline = async () => {
      setIsSyncing(true);
      // Wait a bit for the sync to complete
      setTimeout(async () => {
        await refreshPendingCount();
        setIsSyncing(false);
        setLastSyncTime(new Date());
      }, 2000);
    };

    window.addEventListener('app:back-online', handleBackOnline);
    return () => window.removeEventListener('app:back-online', handleBackOnline);
  }, [refreshPendingCount]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    lastSyncTime,
    hasPendingChanges: pendingCount > 0,
    triggerSync,
    refreshPendingCount,
  };
};
