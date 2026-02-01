# 🏗️ Architecture & Patterns - BilanClair Pro

## Principes Architecturaux

### 1. Séparation des Responsabilités

```typescript
// ❌ Mauvais - Tout dans le composant
export const ProductForm = () => {
  const [formData, setFormData] = useState({});
  const [organization, setOrganization] = useState(null);
  
  const handleSave = async () => {
    const { data } = await supabase
      .from('produits')
      .insert([formData]);
    // ...
  };
  
  return <form>{/* ... */}</form>;
};

// ✅ Bon - Logique métier dans un hook
export const ProductForm = () => {
  const { organization } = useOrganization();
  const { createMutation } = useProducts();
  
  const handleSave = async (formData) => {
    await createMutation.mutateAsync(formData);
  };
  
  return <form onSubmit={handleSave}>{/* ... */}</form>;
};
```

### 2. Hooks pour la Logique Métier

```typescript
// ✅ Bon Pattern
export const useProduits = () => {
  const { user } = useAuth();
  const { organization } = useOrganization();
  
  // Logique centralisée
  const { data, isLoading } = useQuery({
    queryKey: ['produits', organization?.id],
    queryFn: fetchProducts,
  });
  
  return { data, isLoading };
};

// Utilisation dans composants
export const ProductList = () => {
  const { data: produits } = useProduits();
  return <>{produits?.map(...)}</>;
};
```

### 3. Context pour l'État Global

```typescript
// ✅ Bon - Context pour auth & theme
<AuthProvider>
  <ThemeProvider>
    <App />
  </ThemeProvider>
</AuthProvider>

// ❌ Mauvais - Context global pour tout
<GlobalStateProvider>
  <App />
</GlobalStateProvider>
```

---

## Patterns Courants

### Pattern: CRUD avec Hooks

```typescript
// Hook générique CRUD
const { data, isLoading, createMutation, updateMutation, deleteMutation } = useCrudQuery({
  tableName: 'produits',
  queryKey: ['produits'],
});

// Utilisation
const handleCreate = async (product) => {
  await createMutation.mutateAsync(product);
};

const handleUpdate = async (id, updates) => {
  await updateMutation.mutateAsync({ id, ...updates });
};

const handleDelete = async (id) => {
  await deleteMutation.mutateAsync(id);
};
```

### Pattern: Form avec React Hook Form

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const productSchema = z.object({
  nom_produit: z.string().min(1, 'Requis'),
  prix_achat_unitaire: z.number().positive(),
  prix_vente_prevu: z.number().positive(),
});

export const ProductForm = () => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(productSchema),
  });

  const onSubmit = (data) => {
    // Validation automatique grâce à Zod
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('nom_produit')} />
      {errors.nom_produit && <span>{errors.nom_produit.message}</span>}
    </form>
  );
};
```

### Pattern: Query Côté Serveur

```typescript
// ✅ Correct - Utiliser React Query pour caching
const { data, isLoading, error } = useQuery({
  queryKey: ['produits', organizationId],
  queryFn: () => fetchProducts(organizationId),
  staleTime: 1000 * 60 * 5, // 5 minutes
  gcTime: 1000 * 60 * 30,    // 30 minutes
});

// ✅ Mutations avec invalidation
const mutation = useMutation({
  mutationFn: (newProduct) => createProduct(newProduct),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['produits'] });
  },
});
```

### Pattern: Realtime avec Supabase

```typescript
export const useProductsRealtime = (organizationId: string) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`produits-${organizationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'produits',
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ 
            queryKey: ['produits', organizationId] 
          });
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [organizationId, queryClient]);
};
```

---

## Patterns de Composants

### Pattern: Composant Présentatif vs Conteneur

```typescript
// ✅ Présentatif - Reçoit tout en props
export const ProductCard = ({ product, onEdit, onDelete }: ProductCardProps) => (
  <div>
    <h3>{product.nom_produit}</h3>
    <p>{product.prix_vente_prevu}</p>
    <button onClick={() => onEdit(product.id)}>Modifier</button>
    <button onClick={() => onDelete(product.id)}>Supprimer</button>
  </div>
);

// ✅ Conteneur - Logique métier
export const ProductCardContainer = ({ productId }: { productId: string }) => {
  const { data: product } = useProduct(productId);
  const { updateMutation, deleteMutation } = useProducts();

  return (
    <ProductCard
      product={product}
      onEdit={(id) => updateMutation.mutate(id)}
      onDelete={(id) => deleteMutation.mutate(id)}
    />
  );
};
```

### Pattern: Composant Composable

```typescript
// ✅ Composable - Accepte children/slots
export const Modal = ({ isOpen, onClose, title, children }: ModalProps) => (
  <Dialog open={isOpen} onOpenChange={onClose}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);

// Utilisation flexible
<Modal isOpen={true} onClose={handleClose} title="Ajouter Produit">
  <ProductForm onSubmit={handleSubmit} />
</Modal>
```

### Pattern: Composant avec Slots/Compound

```typescript
// ✅ Compound Component Pattern
<Card>
  <CardHeader>
    <CardTitle>Produits</CardTitle>
  </CardHeader>
  <CardContent>
    <ProductList />
  </CardContent>
  <CardFooter>
    <Button>Ajouter</Button>
  </CardFooter>
</Card>
```

---

## Gestion de l'État

### Hiérarchie Recommandée

```
1. URL State (React Router)
   - Filtres, page, sort
   
2. Component State (useState)
   - UI temporaire, formulaires
   
3. Server State (React Query)
   - Données du serveur, cache
   
4. Global State (Context)
   - Auth, Theme
   
5. LocalStorage
   - Préférences utilisateur
```

### Exemple: Gestion Liste Produits

```typescript
export const ProductsPage = () => {
  // 1. URL State
  const [params] = useSearchParams();
  const page = parseInt(params.get('page') ?? '1');
  
  // 2. Component State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  // 3. Server State
  const { data: produits } = useProduits();
  
  // 4. Global State
  const { organization } = useOrganization();
  
  // 5. LocalStorage
  const [viewMode] = useLocalStorage('product-view-mode', 'grid');

  return (
    <div>
      {/* UI utilisant tous les états */}
    </div>
  );
};
```

---

## Typage TypeScript

### Stricter
```typescript
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
  }
}
```

### Types Génériques

```typescript
// ✅ Bon
export interface ApiResponse<T> {
  data: T;
  error?: string;
  status: number;
}

export const fetchData = async <T,>(url: string): Promise<ApiResponse<T>> => {
  // ...
};

const response = await fetchData<Produit[]>('/api/produits');

// ✅ Bon - Utility Types
export type ProductWithoutId = Omit<Produit, 'id'>;
export type ProductUpdate = Partial<ProductWithoutId>;
export type RequiredProduct = Required<Produit>;
```

---

## Performance

### Code Splitting

```typescript
// ✅ Lazy load pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Produits = lazy(() => import('./pages/Produits'));

export const AppRoutes = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/produits" element={<Produits />} />
    </Routes>
  </Suspense>
);
```

### Memoization

```typescript
// ✅ Memoize composants expensive
export const ProductCard = memo(({ product }: Props) => (
  <div>{product.nom_produit}</div>
));

// ✅ Memoize callbacks
const handleDelete = useCallback((id: string) => {
  deleteProduct(id);
}, [deleteProduct]);

// ✅ Memoize valeurs
const sortedProducts = useMemo(
  () => [...products].sort((a, b) => a.nom_produit.localeCompare(b.nom_produit)),
  [products]
);
```

---

## Testing

### Test Patterns

```typescript
describe('ProductForm', () => {
  // Arrange
  const mockProduct = createMockProduct();
  
  // Act
  it('should submit form with valid data', async () => {
    const onSubmit = vi.fn();
    const { getByRole } = render(<ProductForm onSubmit={onSubmit} />);
    
    // Assert
    const submitBtn = getByRole('button', { name: /submit/i });
    await userEvent.click(submitBtn);
    expect(onSubmit).toHaveBeenCalled();
  });
});
```

---

## Ressources

- [React Best Practices](https://react.dev/learn)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/)
- [React Query Patterns](https://tanstack.com/query/latest)
- [Zod Validation](https://zod.dev/)

---

**Dernière mise à jour**: 1 Février 2026
