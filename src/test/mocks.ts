import { vitest, beforeEach, afterEach } from 'vitest';
import { QueryClient } from '@tanstack/react-query';

/**
 * Mock Supabase Client
 * Utilisé pour tous les tests
 */
export const mockSupabaseClient = {
  from: vitest.fn(() => ({
    select: vitest.fn(() => ({
      eq: vitest.fn(() =>
        Promise.resolve({
          data: [],
          error: null,
        })
      ),
    })),
    insert: vitest.fn(() => ({
      select: vitest.fn(() =>
        Promise.resolve({
          data: [{ id: 'test-id', created_at: new Date().toISOString() }],
          error: null,
        })
      ),
    })),
    update: vitest.fn(() => ({
      eq: vitest.fn(() =>
        Promise.resolve({
          data: [{ id: 'test-id', updated_at: new Date().toISOString() }],
          error: null,
        })
      ),
    })),
    delete: vitest.fn(() => ({
      eq: vitest.fn(() =>
        Promise.resolve({
          data: null,
          error: null,
        })
      ),
    })),
  })),
  channel: vitest.fn(() => ({
    on: vitest.fn(function() { return this; }),
    subscribe: vitest.fn(() => 'subscription'),
  })),
  removeChannel: vitest.fn(),
};

/**
 * Mock Auth Context
 */
export const mockAuthContext = {
  user: {
    id: 'test-user-id',
    email: 'test@example.com',
    user_metadata: { role: 'admin' },
  },
  loading: false,
  error: null,
};

/**
 * Mock Organization Context
 */
export const mockOrganizationContext = {
  organization: {
    id: 'test-org-id',
    name: 'Test Organization',
    business_type: 'commerce',
  },
  isAdmin: true,
  loading: false,
};

/**
 * Mock Online Status
 */
export const mockOnlineStatus = {
  isOnline: true,
};

/**
 * Mock data for tests
 */
export const mockProduits = [
  {
    id: '1',
    nom_produit: 'Produit Test 1',
    prix_achat_unitaire: 10,
    quantite_achetee: 100,
    frais_lot: 5,
    cout_unitaire_reel: 10.05,
    prix_vente_prevu: 20,
    organization_id: 'test-org-id',
    created_at: '2026-02-01T00:00:00Z',
    a_des_ventes: false,
  },
  {
    id: '2',
    nom_produit: 'Produit Test 2',
    prix_achat_unitaire: 15,
    quantite_achetee: 50,
    frais_lot: 3,
    cout_unitaire_reel: 15.06,
    prix_vente_prevu: 30,
    organization_id: 'test-org-id',
    created_at: '2026-02-01T00:00:00Z',
    a_des_ventes: true,
  },
];

export const mockVentes = [
  {
    id: 'v1',
    produit_id: '1',
    quantite: 5,
    prix_vente_unitaire: 20,
    chiffre_affaires: 100,
    benefice_ligne: 50,
    date: '2026-02-01',
    organization_id: 'test-org-id',
    created_at: '2026-02-01T10:00:00Z',
  },
  {
    id: 'v2',
    produit_id: '2',
    quantite: 3,
    prix_vente_unitaire: 30,
    chiffre_affaires: 90,
    benefice_ligne: 45,
    date: '2026-02-01',
    organization_id: 'test-org-id',
    created_at: '2026-02-01T11:00:00Z',
  },
];

export const mockFrais = [
  {
    id: 'f1',
    description: 'Frais de transport',
    montant: 50,
    type: 'transport' as const,
    date: '2026-02-01',
    organization_id: 'test-org-id',
    created_at: '2026-02-01T09:00:00Z',
  },
  {
    id: 'f2',
    description: 'Taxes',
    montant: 30,
    type: 'taxes' as const,
    date: '2026-02-01',
    organization_id: 'test-org-id',
    created_at: '2026-02-01T09:30:00Z',
  },
];

/**
 * Create a fresh QueryClient for each test
 */
export const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
};
