# 🤝 Guide de Contribution - BilanClair Pro

Nous accueillons les contributions ! Ce guide explique comment contribuer au projet.

---

## 📋 Code de Conduite

Tous les contributeurs doivent respecter notre Code de Conduite :

- ✅ Être respectueux et inclusif
- ✅ Accepter les critiques constructives
- ✅ Se concentrer sur le projet
- ✅ Signaler les problèmes de manière professionnelle

---

## 🚀 Avant de Commencer

### 1. Fork & Clone

```bash
# Fork sur GitHub
git clone https://github.com/YOUR_USERNAME/bilan-clair-pro-main.git
cd bilan-clair-pro-main/bilan-clair-pro-main

# Ajouter upstream
git remote add upstream https://github.com/ORIGINAL/bilan-clair-pro-main.git
```

### 2. Créer une Branche

```bash
# Toujours depuis la branche main
git checkout main
git pull upstream main

# Créer feature branch
git checkout -b feature/ma-fonctionnalite
# ou
git checkout -b fix/correction-bug
# ou
git checkout -b docs/amelioration-docs
```

### 3. Installer

```bash
npm install
cp .env.example .env.local
# Configurer .env.local
```

---

## 💻 Développement

### Setup Dev

```bash
npm run dev           # Lancer serveur
npm run test -- --watch   # Tests en mode watch
npm run storybook    # Voir composants
```

### Standards de Code

#### TypeScript
- ✅ Types stricts
- ✅ `noImplicitAny: true`
- ✅ Pas d'`any` non documenté
- ✅ Interfaces documentées

```typescript
// ✅ BON
interface Product {
  /** ID unique du produit */
  id: string;
  /** Nom du produit */
  name: string;
}

// ❌ MAUVAIS
interface Product {
  id: any;
  name: any;
}
```

#### ESLint & Formatting
- ✅ Respecter ESLint config
- ✅ Indentation 2 espaces
- ✅ Guillemets simples pour imports
- ✅ Pas de logs console (sauf logger.ts)

```bash
npm run lint          # Vérifier ESLint
```

#### Nommage
- ✅ Composants: PascalCase (`ProductCard.tsx`)
- ✅ Hooks: camelCase (`useProducts.ts`)
- ✅ Utils: camelCase (`formatDate.ts`)
- ✅ Types: PascalCase (`Product.ts`)

#### Commentaires
```typescript
// ✅ BON - Expliquer le pourquoi
// Filter products by organization to avoid RLS issues
const filtered = products.filter(p => p.org_id === orgId);

// ❌ MAUVAIS - Redondant
// Loop through products
products.forEach(p => {});
```

---

## 🧪 Tests

### Ajouter des Tests

**Pattern:**
```typescript
describe('ProductForm', () => {
  it('should submit form correctly', () => {
    // Arrange
    const mockData = createMockProduct();
    
    // Act
    const { getByRole } = render(<ProductForm />);
    const submitBtn = getByRole('button', { name: /submit/i });
    
    // Assert
    expect(submitBtn).toBeInTheDocument();
  });
});
```

**Exigences:**
- ✅ 70%+ coverage sur nouveaux fichiers
- ✅ Tests pour logique métier critique
- ✅ Tests pour composants public API
- ✅ Noms descriptifs

```bash
# Lancer tests
npm run test

# Avec coverage
npm run test:coverage

# Mode watch
npm run test -- --watch
```

---

## 📖 Documentation

### Ajouter une Story

**Pattern:**
```typescript
import type { Meta, StoryObj } from '@storybook/react';
import { ProductCard } from './ProductCard';

const meta = {
  title: 'Components/ProductCard',
  component: ProductCard,
  tags: ['autodocs'],
  argTypes: {
    product: { control: 'object' },
  },
} satisfies Meta<typeof ProductCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    product: mockProduct,
  },
};
```

**Exigences:**
- ✅ Story pour chaque composant public
- ✅ Variantes principales documentées
- ✅ Props bien documentées
- ✅ Exemples réalistes

### Documenter du Code

```typescript
/**
 * Calcule le bénéfice sur une vente
 * @param prixVente Prix de vente unitaire
 * @param coutUnitaire Coût réel unitaire
 * @param quantite Quantité vendue
 * @returns Bénéfice total en euros
 */
export const calculateProfit = (
  prixVente: number,
  coutUnitaire: number,
  quantite: number,
): number => {
  return (prixVente - coutUnitaire) * quantite;
};
```

---

## 🐛 Signaler les Bugs

### Checklist du Bug Report

- [ ] **Titre clair** - Décris le problème en une ligne
- [ ] **Environnement** - OS, Node version, npm version
- [ ] **Étapes de reproduction** - Détail exact pour reproduire
- [ ] **Résultat observé** - Qu'est-ce qui se passe
- [ ] **Résultat attendu** - Qu'est-ce qui devrait se passer
- [ ] **Logs/Screenshots** - Contexte pour aider au debugging

### Template

```markdown
**Version**: 1.0.0
**Node.js**: 18.16.0
**npm**: 9.8.1
**OS**: Windows/Mac/Linux

## Étapes de Reproduction

1. Aller à la page Produits
2. Cliquer sur "Ajouter"
3. Remplir formulaire
4. Soumettre

## Résultat Observé

La page crash avec erreur X

## Résultat Attendu

Le produit devrait être créé avec succès

## Logs

```
Error: Cannot read property 'id' of undefined
```
```

---

## 📝 Commits

### Style Commits

Utiliser format conventionnel:

```
type(scope): description

feat(hooks): add useCrudBase hook for CRUD operations
fix(products): resolve product list not updating
docs(readme): add testing section
test(hooks): add tests for useCrudBase
refactor(components): simplify ProductCard logic
```

**Types:**
- `feat` - Nouvelle fonctionnalité
- `fix` - Correction bug
- `docs` - Modification documentation
- `test` - Ajout/modification tests
- `refactor` - Refactorisation code
- `perf` - Amélioration performance
- `ci` - Changement CI/CD
- `chore` - Maintenance (deps, config)

### Bonnes Pratiques

- ✅ Commits atomiques (une seule chose par commit)
- ✅ Messages clairs et descriptifs
- ✅ Référencer les issues: `fix #123`
- ✅ Pas de commits secrets: `WIP`, `temp`, `xxx`

```bash
# Avant push
git log --oneline origin/main..HEAD
# Vérifier messages et commits
```

---

## 🔀 Pull Request

### Avant de Soumettre

```bash
# 1. Update depuis upstream
git fetch upstream
git rebase upstream/main

# 2. Vérifier le code
npm run lint
npm run test

# 3. Build test
npm run build

# 4. Push
git push origin feature/ma-fonctionnalite
```

### Template PR

```markdown
## Description

Décrire le changement et pourquoi

Fixes #123
Related to #456

## Type de Changement

- [ ] Bug fix
- [ ] Nouvelle fonctionnalité
- [ ] Breaking change
- [ ] Documentation

## Checklist

- [ ] Linter passe (`npm run lint`)
- [ ] Tests passent (`npm run test`)
- [ ] Build réussit (`npm run build`)
- [ ] Documentation mise à jour
- [ ] Story Storybook créée/mise à jour
- [ ] Pas de console.log

## Screenshots (si applicable)

Avant:
![image]

Après:
![image]
```

### Processus Review

1. **Maintainers Review** - Vérifier qualité code
2. **CI Checks** - Tests & linting automatiques
3. **Changes Requested** - Si modifications nécessaires
4. **Approved** - Prêt à merger
5. **Merged** - Intégré dans main

---

## 🎯 Types de Contributions

### Nouvelles Fonctionnalités

1. Ouvrir une issue pour discussion
2. Attendre validation de l'équipe
3. Implémenter avec tests
4. Soumettre PR
5. Review & merge

### Corrections de Bugs

1. Créer issue avec reproduction
2. Implémenter fix avec test
3. Soumettre PR
4. Urgent? Marquer `priority:high`

### Documentation

1. Amélioration: éditer directement `.md`
2. Nouvelle doc: créer fichier + index
3. PR avec explications
4. Merge rapide si clair

### Tests

1. Identifier code non testé
2. Ajouter tests
3. Vérifier coverage
4. PR avec tests complets

---

## 📚 Ressources

### Interne
- [QUICKSTART.md](./QUICKSTART.md) - Démarrage rapide
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) - Patterns
- [docs/STORYBOOK.md](./docs/STORYBOOK.md) - Composants

### Externe
- [Git Workflow](https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflow)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

## 🎓 Pour Commencer

1. **Chercher issues:** Label `good first issue`
2. **Commenter:** "Je prends celui-ci"
3. **Implémenter:** Suivre ce guide
4. **PR:** Soumettre quand prêt
5. **Review:** Intégrer feedbacks

---

## 📞 Questions?

- Poser question dans l'issue
- Discuter dans PR
- Contacter maintainers

---

## ❤️ Merci!

Votre contribution aide à rendre BilanClair Pro meilleur pour tous! 🚀

---

*Last updated: 1 Février 2026*
