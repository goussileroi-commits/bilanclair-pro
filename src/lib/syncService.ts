import { supabase } from '@/integrations/supabase/client';
import { offlineStorage, PendingOperation } from './offlineStorage';
import { toast } from 'sonner';
import { logError } from './logger';

const MAX_RETRIES = 3;
const SYNC_DEBOUNCE_MS = 1000;

let syncTimeout: ReturnType<typeof setTimeout> | null = null;

export const syncService = {
  isSyncing: false,
  lastSyncTime: null as Date | null,

  async syncPendingOperations(): Promise<{ success: number; failed: number }> {
    if (this.isSyncing) {
      return { success: 0, failed: 0 };
    }

    this.isSyncing = true;
    let success = 0;
    let failed = 0;

    try {
      const operations = await offlineStorage.getPendingOperations();
      
      if (operations.length === 0) {
        return { success: 0, failed: 0 };
      }

      console.log(`[Sync] Starting sync of ${operations.length} pending operations`);

      // Sort by timestamp to maintain order
      operations.sort((a, b) => a.timestamp - b.timestamp);

      for (const op of operations) {
        try {
          await this.executeOperation(op);
          await offlineStorage.removePendingOperation(op.id);
          success++;
          console.log(`[Sync] Operation ${op.id} (${op.type} ${op.table}) synced successfully`);
        } catch (error: any) {
          console.error(`[Sync] Failed to sync operation ${op.id}:`, error);
          
          // Check if it's a conflict or data already exists
          const isConflict = error?.code === '23505' || error?.message?.includes('duplicate');
          const isNotFound = error?.code === '42P01' || error?.message?.includes('not found');
          
          if (isConflict && op.type === 'create') {
            // Item already exists, remove the pending operation
            console.log(`[Sync] Operation ${op.id} was a duplicate, removing from queue`);
            await offlineStorage.removePendingOperation(op.id);
            success++;
          } else if (isNotFound && op.type === 'delete') {
            // Item already deleted, remove the pending operation
            console.log(`[Sync] Operation ${op.id} target already deleted, removing from queue`);
            await offlineStorage.removePendingOperation(op.id);
            success++;
          } else if (op.retries < MAX_RETRIES) {
            await offlineStorage.updatePendingOperation({
              ...op,
              retries: op.retries + 1,
            });
            failed++;
          } else {
            // Max retries reached, remove the operation and log
            await offlineStorage.removePendingOperation(op.id);
            logError(`syncService.maxRetriesReached`, { operation: op, error });
            console.error(`[Sync] Operation ${op.id} failed after ${MAX_RETRIES} retries, removing`);
            failed++;
          }
        }
      }

      this.lastSyncTime = new Date();
      return { success, failed };
    } finally {
      this.isSyncing = false;
    }
  },

  async executeOperation(op: PendingOperation): Promise<void> {
    const { type, table, data } = op;
    
    // Map internal table names to Supabase table names
    const tableMap: Record<string, string> = {
      produits: 'produits',
      ventes: 'ventes',
      frais: 'frais_globaux',
      categories: 'categories',
    };
    
    const supabaseTable = tableMap[table] || table;

    switch (type) {
      case 'create':
        // Remove temp ID if present
        const { id: tempId, ...createData } = data;
        const { error: createError } = await supabase
          .from(supabaseTable as 'produits')
          .insert([createData]);
        if (createError) throw createError;
        break;

      case 'update':
        const { id: updateId, ...updateData } = data;
        const { error: updateError } = await supabase
          .from(supabaseTable as 'produits')
          .update(updateData)
          .eq('id', updateId);
        if (updateError) throw updateError;
        break;

      case 'delete':
        const { error: deleteError } = await supabase
          .from(supabaseTable as 'produits')
          .delete()
          .eq('id', data.id);
        if (deleteError) throw deleteError;
        break;
    }
  },

  // Sync data from server to local storage (full sync)
  async syncFromServer(userId: string): Promise<void> {
    try {
      console.log('[Sync] Starting full sync from server...');
      
      // Sync produits
      const { data: produits, error: produitsError } = await supabase
        .from('produits')
        .select('*')
        .eq('user_id', userId);
      
      if (produitsError) {
        console.error('[Sync] Error syncing produits:', produitsError);
      } else if (produits) {
        await offlineStorage.clearStore('produits');
        await offlineStorage.saveItems('produits', produits);
        console.log(`[Sync] Synced ${produits.length} produits`);
      }

      // Sync ventes
      const { data: ventes, error: ventesError } = await supabase
        .from('ventes')
        .select('*')
        .eq('user_id', userId);
      
      if (ventesError) {
        console.error('[Sync] Error syncing ventes:', ventesError);
      } else if (ventes) {
        await offlineStorage.clearStore('ventes');
        await offlineStorage.saveItems('ventes', ventes);
        console.log(`[Sync] Synced ${ventes.length} ventes`);
      }

      // Sync frais
      const { data: frais, error: fraisError } = await supabase
        .from('frais_globaux')
        .select('*')
        .eq('user_id', userId);
      
      if (fraisError) {
        console.error('[Sync] Error syncing frais:', fraisError);
      } else if (frais) {
        await offlineStorage.clearStore('frais');
        await offlineStorage.saveItems('frais', frais);
        console.log(`[Sync] Synced ${frais.length} frais`);
      }

      // Sync categories
      const { data: categories, error: categoriesError } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId);
      
      if (categoriesError) {
        console.error('[Sync] Error syncing categories:', categoriesError);
      } else if (categories) {
        await offlineStorage.clearStore('categories');
        await offlineStorage.saveItems('categories', categories);
        console.log(`[Sync] Synced ${categories.length} categories`);
      }

      this.lastSyncTime = new Date();
      console.log('[Sync] Full sync completed');
    } catch (error) {
      console.error('[Sync] Failed to sync from server:', error);
      logError('syncService.syncFromServer', error);
    }
  },

  // Debounced sync for back-online event
  debouncedSync(): void {
    if (syncTimeout) {
      clearTimeout(syncTimeout);
    }
    syncTimeout = setTimeout(async () => {
      if (navigator.onLine) {
        await this.syncPendingOperations();
      }
    }, SYNC_DEBOUNCE_MS);
  },
};

// Listen for back-online event
if (typeof window !== 'undefined') {
  window.addEventListener('app:back-online', async () => {
    console.log('[Sync] Back online, starting sync...');
    
    // First sync pending operations to server
    const { success, failed } = await syncService.syncPendingOperations();
    
    if (success > 0) {
      toast.success(`${success} opération(s) synchronisée(s)`, {
        description: 'Les données ont été mises à jour sur le serveur.',
        duration: 4000,
      });
    }
    
    if (failed > 0) {
      toast.error(`${failed} opération(s) en échec`, {
        description: 'Certaines opérations seront réessayées.',
        duration: 5000,
      });
    }
  });

  // Also listen for visibility change to sync when app comes to foreground
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      syncService.debouncedSync();
    }
  });
}
