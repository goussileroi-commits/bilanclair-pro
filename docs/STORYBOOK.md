# 📖 Storybook - Composants UI

## Vue d'ensemble

Storybook est un outil pour développer, tester et documenter les composants UI de manière isolée.

### Lancer Storybook

```bash
npm run storybook
# Storybook démarre sur http://localhost:6006
```

### Build Storybook

```bash
npm run build:storybook
# Génère une version statique dans ./storybook-static
```

---

## Structure des Stories

### Fichier Story Standard

```typescript
// src/components/ui/Button.stories.ts
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '@/components/ui/button';

const meta = {
  title: 'UI/Button',           // Catégorie et titre
  component: Button,             // Composant à documenter
  parameters: {
    layout: 'centered',          // Layout par défaut
  },
  tags: ['autodocs'],            // Génère docs automatiques
  argTypes: {                     // Contrôles pour les props
    variant: {
      control: 'select',
      options: ['default', 'outline'],
    },
    disabled: {
      control: 'boolean',
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// Variante par défaut
export const Default: Story = {
  args: {
    children: 'Bouton',
  },
};

// Avec props spécifiques
export const Outline: Story = {
  args: {
    children: 'Bouton Outline',
    variant: 'outline',
  },
};
```

---

## Composants Documentés

### ✅ UI Components de Base

| Composant | Chemin | Status |
|-----------|--------|--------|
| Button | `button.stories.ts` | ✅ |
| Card | `card.stories.tsx` | ✅ |
| Input | `input.stories.tsx` | ✅ |
| Label | À créer | ⏳ |
| Select | À créer | ⏳ |
| Tabs | À créer | ⏳ |
| Dialog | À créer | ⏳ |
| Tooltip | À créer | ⏳ |
| Alert | À créer | ⏳ |

### 🔄 Composants Business (À Documenter)

```typescript
// ProductCard.stories.tsx
// VenteForm.stories.tsx
// ExpenseCard.stories.tsx
// DashboardChart.stories.tsx
// EmployeeList.stories.tsx
```

---

## Patterns & Best Practices

### 1. Stories Réalistes

```typescript
// ✅ BON - Montre l'usage réel
export const ProductList: Story = {
  render: () => (
    <div className="space-y-4">
      {mockProducts.map(product => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  ),
};

// ❌ MAUVAIS - Trop simplifié
export const Simple: Story = {
  args: {
    title: 'Title',
  },
};
```

### 2. Documenter les Interactions

```typescript
import { userEvent, within } from '@storybook/test';

export const Interactive: Story = {
  render: () => <Button onClick={() => console.log('clicked')}>Click me</Button>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    await userEvent.click(button);
  },
};
```

### 3. Variantes Compréhensibles

```typescript
export const Variants: Story = {
  render: () => (
    <div className="flex gap-4">
      <Button variant="default">Default</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="ghost">Ghost</Button>
    </div>
  ),
};
```

### 4. États Multiples

```typescript
export const States: Story = {
  render: () => (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-sm">Default</h3>
        <Button>Bouton</Button>
      </div>
      <div>
        <h3 className="mb-2 text-sm">Disabled</h3>
        <Button disabled>Désactivé</Button>
      </div>
      <div>
        <h3 className="mb-2 text-sm">Loading</h3>
        <Button disabled>Chargement...</Button>
      </div>
    </div>
  ),
};
```

---

## Contrôles Disponibles

### Argypes Controls

```typescript
argTypes: {
  // Texte
  label: { control: 'text' },
  
  // Sélection
  variant: {
    control: 'select',
    options: ['default', 'outline'],
  },
  
  // Boolean
  disabled: { control: 'boolean' },
  
  // Nombre
  count: { control: 'number' },
  
  // Couleur
  color: { control: 'color' },
  
  // Date
  date: { control: 'date' },
  
  // Object
  data: { control: 'object' },
  
  // Array
  items: { control: 'object' },
}
```

---

## Mock Data

### Utiliser des Fixtures

```typescript
// src/test/fixtures.ts
export const mockProduct = {
  id: '1',
  nom_produit: 'Produit Test',
  prix_achat_unitaire: 50,
  prix_vente_prevu: 75,
};

export const mockProducts = [mockProduct, ...];

// Dans story
import { mockProducts } from '@/test/fixtures';

export const WithProducts: Story = {
  args: {
    products: mockProducts,
  },
};
```

---

## Organisation des Stories

### Structure Recommandée

```
src/
├── components/
│   ├── ui/
│   │   ├── Button/
│   │   │   ├── Button.tsx
│   │   │   ├── Button.stories.ts
│   │   │   └── Button.test.ts
│   │   ├── Card/
│   │   ├── Input/
│   │   └── ...
│   ├── admin/
│   │   ├── UserManagement/
│   │   │   ├── UserManagement.tsx
│   │   │   ├── UserManagement.stories.tsx
│   │   │   └── UserManagement.test.tsx
│   │   └── ...
```

---

## Checklist de Documentation

Avant de merged une story, vérifier :

- [ ] Story couvre tous les variants majeurs
- [ ] Props documentées avec JSDoc
- [ ] Exemple réaliste fourni
- [ ] Supports light/dark mode
- [ ] Responsive design testé
- [ ] Accessible (WCAG)
- [ ] Description claire

---

## Déployer Storybook

### Vercel

```bash
# Dans vercel.json
{
  "buildCommand": "npm run build:storybook",
  "outputDirectory": "storybook-static"
}
```

### GitHub Pages

```bash
# Package.json script
"deploy-storybook": "gh-pages -d storybook-static"
```

### Netlify

```bash
# netlify.toml
[build]
  command = "npm run build:storybook"
  publish = "storybook-static"
```

---

## Ressources

- [Storybook Docs](https://storybook.js.org/docs/react/get-started/introduction)
- [MDX Docs](https://storybook.js.org/docs/react/api/mdx-file-stories)
- [Interactions Testing](https://storybook.js.org/docs/react/writing-stories/play-function)
- [Accessibility](https://storybook.js.org/docs/react/writing-stories/accessibility-testing)

---

## Prochaines Étapes

1. ✅ Configurer Storybook
2. ✅ Créer 3 stories d'exemple (Button, Card, Input)
3. ⏳ Documenter tous les UI components
4. ⏳ Ajouter les composants business
5. ⏳ Configurer CI pour valider stories
6. ⏳ Déployer Storybook publiquement
