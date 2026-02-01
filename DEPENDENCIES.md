# 📦 Installation des Dépendances - BilanClair Pro

## Dépendances Ajoutées

Voici toutes les dépendances ajoutées pour les recommandations de réfactorisation.

### Installation Rapide

```bash
# Tout en une seule commande
npm install --save-dev \
  vitest \
  @vitest/ui \
  @vitest/coverage-v8 \
  jsdom \
  @testing-library/react \
  @testing-library/jest-dom \
  @testing-library/user-event \
  @storybook/react \
  @storybook/react-vite \
  @storybook/addon-essentials \
  @storybook/addon-interactions \
  @storybook/addon-onboarding \
  @storybook/blocks \
  @storybook/test \
  storybook
```

### Ou avec bun

```bash
bun add --dev \
  vitest \
  @vitest/ui \
  @vitest/coverage-v8 \
  jsdom \
  @testing-library/react \
  @testing-library/jest-dom \
  @testing-library/user-event \
  @storybook/react \
  @storybook/react-vite \
  @storybook/addon-essentials \
  @storybook/addon-interactions \
  @storybook/addon-onboarding \
  @storybook/blocks \
  @storybook/test \
  storybook
```

---

## Détail des Dépendances

### Testing Framework

| Package | Version | Raison |
|---------|---------|--------|
| `vitest` | ^1.1.0 | Framework de test principal |
| `@vitest/ui` | ^1.1.0 | Interface UI pour les tests |
| `@vitest/coverage-v8` | ^1.1.0 | Couverture de code |
| `jsdom` | ^23.0.1 | Environnement DOM pour tests |

### Testing Utilities

| Package | Version | Raison |
|---------|---------|--------|
| `@testing-library/react` | ^14.1.2 | Tester composants React |
| `@testing-library/jest-dom` | ^6.1.5 | Matchers DOM |
| `@testing-library/user-event` | ^14.5.1 | Simuler interactions utilisateur |

### Storybook & Addons

| Package | Version | Raison |
|---------|---------|--------|
| `storybook` | ^8.0.0 | Framework principal |
| `@storybook/react` | ^8.0.0 | Support React |
| `@storybook/react-vite` | ^8.0.0 | Integration Vite |
| `@storybook/addon-essentials` | ^8.0.0 | Addons essentiels |
| `@storybook/addon-interactions` | ^8.0.0 | Interactions dans stories |
| `@storybook/addon-onboarding` | ^8.0.0 | Guide onboarding |
| `@storybook/blocks` | ^8.0.0 | Composants UI Storybook |
| `@storybook/test` | ^8.0.0 | Testing library Storybook |

---

## Vérification Installation

```bash
# Vérifier Vitest
npx vitest --version

# Vérifier Storybook
npx storybook --version

# Vérifier dépendances
npm list vitest
npm list storybook
```

---

## Configuration Post-Installation

### 1. Vitest

Fichier déjà créé: `vitest.config.ts`

Fonctionnalités:
- ✅ Environnement jsdom
- ✅ Auto-imports globals
- ✅ Coverage reporting
- ✅ Setup files

### 2. Storybook

Fichiers déjà créés:
- ✅ `.storybook/main.ts`
- ✅ `.storybook/preview.ts`

Fonctionnalités:
- ✅ Tailwind CSS
- ✅ Alias path (@/)
- ✅ Dark mode support
- ✅ Responsive preview

---

## Scripts npm Configurés

Ajoutés au `package.json`:

```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage",
    "storybook": "storybook dev -p 6006",
    "build:storybook": "storybook build"
  }
}
```

---

## Utilisation Immédiate

### Tests
```bash
npm run test
npm run test:ui
npm run test:coverage
```

### Storybook
```bash
npm run storybook
# http://localhost:6006
```

---

## Taille du Bundle

### Avant
- Dependencies: ~450 MB

### Après (ajoute)
- Vitest: ~120 MB
- Storybook: ~250 MB
- **Total ajouté: ~370 MB** (dev only)

⚠️ **Note**: Ces dépendances sont `devDependencies` et n'affectent pas le bundle de production.

---

## Compatibilité

Toutes les dépendances sont compatibles avec:
- ✅ Node.js 18+
- ✅ npm 9+
- ✅ TypeScript 5.8+
- ✅ React 18+
- ✅ Vite 5+

---

## Troubleshooting

### Erreur: "Cannot find module 'vitest'"
```bash
npm install --save-dev vitest
npm run test
```

### Erreur: Storybook ne démarre pas
```bash
npm install --save-dev @storybook/react @storybook/react-vite
npm run storybook
```

### Erreur de version
```bash
npm install --legacy-peer-deps
```

### Cache Problématique
```bash
npm run clean
npm install
npm run test
```

---

## Documentation Disponible

- [Vitest Documentation](https://vitest.dev/)
- [Storybook Documentation](https://storybook.js.org/)
- [Testing Library](https://testing-library.com/)

---

## Prochaines Étapes

1. ✅ Installer dépendances: `npm install`
2. ✅ Vérifier installation: `npm run test`, `npm run storybook`
3. ✅ Créer premiers tests
4. ✅ Documenter composants dans Storybook
5. ✅ Configurer CI/CD avec tests

---

*Dernière mise à jour: 1 Février 2026*
