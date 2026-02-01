import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Produit, Vente, FraisGlobal, Category } from '@/types';

interface OfflineDB extends DBSchema {
  produits: {
    key: string;
    value: Produit;
    indexes: { 'by-user': string };
  };
  ventes: {
    key: string;
    value: Vente;
    indexes: { 'by-user': string };
  };
  frais: {
    key: string;
    value: FraisGlobal;
    indexes: { 'by-user': string };
  };
  categories: {
    key: string;
    value: Category;
    indexes: { 'by-user': string };
  };
  pendingOperations: {
    key: string;
    value: PendingOperation;
    indexes: { 'by-timestamp': number };
  };
}

export interface PendingOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  table: 'produits' | 'ventes' | 'frais' | 'categories';
  data: any;
  timestamp: number;
  retries: number;
}

const DB_NAME = 'bilan-clair-offline';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<OfflineDB> | null = null;

export const getDB = async (): Promise<IDBPDatabase<OfflineDB>> => {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<OfflineDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Produits store
      if (!db.objectStoreNames.contains('produits')) {
        const produitsStore = db.createObjectStore('produits', { keyPath: 'id' });
        produitsStore.createIndex('by-user', 'user_id');
      }

      // Ventes store
      if (!db.objectStoreNames.contains('ventes')) {
        const ventesStore = db.createObjectStore('ventes', { keyPath: 'id' });
        ventesStore.createIndex('by-user', 'user_id');
      }

      // Frais store
      if (!db.objectStoreNames.contains('frais')) {
        const fraisStore = db.createObjectStore('frais', { keyPath: 'id' });
        fraisStore.createIndex('by-user', 'user_id');
      }

      // Categories store
      if (!db.objectStoreNames.contains('categories')) {
        const categoriesStore = db.createObjectStore('categories', { keyPath: 'id' });
        categoriesStore.createIndex('by-user', 'user_id');
      }

      // Pending operations store
      if (!db.objectStoreNames.contains('pendingOperations')) {
        const pendingStore = db.createObjectStore('pendingOperations', { keyPath: 'id' });
        pendingStore.createIndex('by-timestamp', 'timestamp');
      }
    },
  });

  return dbInstance;
};

// Generic CRUD operations for offline storage
export const offlineStorage = {
  // Save data to local storage
  async saveItems<T extends { id: string }>(
    storeName: 'produits' | 'ventes' | 'frais' | 'categories',
    items: T[]
  ): Promise<void> {
    const db = await getDB();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    
    for (const item of items) {
      await store.put(item as any);
    }
    
    await tx.done;
  },

  // Get all items for a user
  async getItems<T>(
    storeName: 'produits' | 'ventes' | 'frais' | 'categories',
    userId: string
  ): Promise<T[]> {
    const db = await getDB();
    const tx = db.transaction(storeName, 'readonly');
    const index = tx.store.index('by-user');
    return await index.getAll(userId) as T[];
  },

  // Save a single item
  async saveItem<T extends { id: string }>(
    storeName: 'produits' | 'ventes' | 'frais' | 'categories',
    item: T
  ): Promise<void> {
    const db = await getDB();
    await db.put(storeName, item as any);
  },

  // Delete an item
  async deleteItem(
    storeName: 'produits' | 'ventes' | 'frais' | 'categories',
    id: string
  ): Promise<void> {
    const db = await getDB();
    await db.delete(storeName, id);
  },

  // Clear all items in a store
  async clearStore(storeName: 'produits' | 'ventes' | 'frais' | 'categories'): Promise<void> {
    const db = await getDB();
    await db.clear(storeName);
  },

  // Pending operations management
  async addPendingOperation(operation: Omit<PendingOperation, 'id' | 'timestamp' | 'retries'>): Promise<void> {
    const db = await getDB();
    const op: PendingOperation = {
      ...operation,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      retries: 0,
    };
    await db.add('pendingOperations', op);
  },

  async getPendingOperations(): Promise<PendingOperation[]> {
    const db = await getDB();
    const tx = db.transaction('pendingOperations', 'readonly');
    const index = tx.store.index('by-timestamp');
    return await index.getAll();
  },

  async removePendingOperation(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('pendingOperations', id);
  },

  async updatePendingOperation(operation: PendingOperation): Promise<void> {
    const db = await getDB();
    await db.put('pendingOperations', operation);
  },

  async getPendingCount(): Promise<number> {
    const db = await getDB();
    return await db.count('pendingOperations');
  },
};
