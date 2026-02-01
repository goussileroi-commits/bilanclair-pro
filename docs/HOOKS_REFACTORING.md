# 📚 Guide de Refactorisation des Hooks

## Migration Guide - Hooks Consolidés

### Vue d'ensemble
Nous avons consolidé les hooks dupliqués en utilisant des hooks génériques réutilisables pour réduire la duplication de code et améliorer la maintenabilité.

---

## Hooks Génériques

### 1. `useCrudBase.ts` - Fondations CRUD

#### `useCrudQuery<T>`
Hook générique pour les opérations de lecture avec support realtime.

```typescript
import { useCrudQuery } from '@/hooks/useCrudBase';

// Usage
const { data, isLoading, error } = useCrudQuery({
  tableName: 'produits',
  queryKey: ['produits', orgId],
  filterField: 'organization_id',
  filterValue: orgId,
  realTimeChannel: 'produits-realtime',
});
```

#### `useCrudMutation<T>`
Hook générique pour les opérations CRUD (Create, Update, Delete).

```typescript
import { useCrudMutation } from '@/hooks/useCrudBase';

const { createMutation, updateMutation, deleteMutation } = useCrudMutation({
  tableName: 'produits',
  queryKey: ['produits', orgId],
});

// Créer
await createMutation.mutateAsync(newProduct);

// Mettre à jour
await updateMutation.mutateAsync({ id: '123', nom_produit: 'New Name' });

// Supprimer
await deleteMutation.mutateAsync('123');
```

---

### 2. `useOrganizationData.ts` - Logique Commune

Hook qui combine la logique commune pour toutes les données d'organisation :
- Sync offline automatique
- Realtime updates
- CRUD complet

```typescript
import { useOrganizationData } from '@/hooks/useOrganizationData';

const data = useOrganizationData<Produit>('produits', 'produits');
const { data: produits, isLoading, createMutation, updateMutation, deleteMutation } = data;
```

---

## Hooks Consolidés

### Avant (Duplication)
```typescript
// useProduits.ts - 234 lignes
export const useProduits = () => {
  // Code dupliqué pour:
  // - Sync offline
  // - Realtime
  // - CRUD
};

// useEmployeeProducts.ts - 76 lignes
export const useEmployeeProducts = () => {
  // Code similaire mais pour les employés
};
```

### Après (Consolidé)
```typescript
// useOrganizationData.ts - Logique partagée
export const useProducts = () => {
  return useOrganizationData<Produit>('produits', 'produits');
};
```

---

## Migration Pas à Pas

### Étape 1: Remplacer `useProduits` par `useProducts`

**Ancien code:**
```typescript
import { useProduits } from '@/hooks/useProduits';

const { produits, isLoading, addProduit, updateProduit, deleteProduit } = useProduits();
```

**Nouveau code:**
```typescript
import { useProducts } from '@/hooks/useOrganizationData';

const { data: produits, isLoading, createMutation, updateMutation, deleteMutation } = useProducts();
```

### Étape 2: Remplacer `useVentes` par `useSales`

**Ancien code:**
```typescript
import { useVentes } from '@/hooks/useVentes';

const { ventes, isLoading } = useVentes();
```

**Nouveau code:**
```typescript
import { useSales } from '@/hooks/useOrganizationData';

const { data: ventes, isLoading } = useSales();
```

### Étape 3: Remplacer `useFrais` par `useExpenses`

**Ancien code:**
```typescript
import { useFrais } from '@/hooks/useFrais';

const { frais, isLoading } = useFrais();
```

**Nouveau code:**
```typescript
import { useExpenses } from '@/hooks/useOrganizationData';

const { data: frais, isLoading } = useExpenses();
```

---

## Bénéfices

✅ **Réduction de code** - De ~500 lignes à ~100 lignes
✅ **Maintenance** - Une source unique de vérité
✅ **Cohérence** - Même logique pour tous les types de données
✅ **Type-safe** - Génériques TypeScript stricts
✅ **Testabilité** - Tests centralisés et réutilisables
✅ **Extensibilité** - Facile d'ajouter de nouveaux types

---

## Cas d'Usage Avancés

### Hooks Employee-Specific

Les hooks employee (`useEmployeeProducts`, `useEmployeeSales`) utilisent une RPC pour valider les permissions côté serveur. Ils restent séparés car ils ont une logique d'authentification différente.

```typescript
// Reste séparé mais peut utiliser les mêmes structures
export const useEmployeeProducts = () => {
  const { employeeSession, sessionToken } = useEmployeeSession();
  
  return useQuery({
    queryKey: ['employee-products'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_organization_products', {
        _session_token: sessionToken
      });
      // ...
    },
  });
};
```

---

## Tests

Les hooks génériques peuvent être testés une seule fois :

```typescript
// src/hooks/__tests__/useCrudBase.test.ts
describe('useCrudBase', () => {
  it('should query data correctly', () => {
    // Test générique applicable à tous les types
  });

  it('should support realtime updates', () => {
    // Test realtime
  });

  it('should handle mutations', () => {
    // Test mutations
  });
});
```

---

## Fichiers Dépréciés

Les fichiers suivants peuvent être archivés après migration complète :
- `useProduits.ts` → Utiliser `useProducts` d'`useOrganizationData`
- `useVentes.ts` → Utiliser `useSales` d'`useOrganizationData`
- `useFrais.ts` → Utiliser `useExpenses` d'`useOrganizationData`

Les fichiers employee-specific restent :
- `useEmployeeProducts.ts` ✓
- `useEmployeeSales.ts` ✓

---

## Questions Fréquentes

**Q: Les performances seront identiques ?**
A: Oui, même logique React Query, pas de surcharge supplémentaire.

**Q: Puis-je migrer progressivement ?**
A: Oui, les deux versions peuvent coexister. Migrerez progressivement par module.

**Q: Et les cas spécifiques ?**
A: Les hooks génériques acceptent des `fetchFn` personnalisées pour les cas complexes.

```typescript
const { data } = useCrudQuery(config, async () => {
  // Logique personnalisée
  const result = await customFetch();
  return result;
});
```

---

## Checklist de Migration

- [ ] Installer les nouveaux hooks
- [ ] Mettre à jour les imports dans les composants
- [ ] Tester chaque page/composant
- [ ] Vérifier realtime updates
- [ ] Tester sync offline
- [ ] Archiver anciens hooks
- [ ] Mettre à jour la documentation
- [ ] Déployer en production
