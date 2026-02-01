# 📊 BilanClair Pro - Plateforme SaaS de Gestion Commerciale

<div align="center">

[![React](https://img.shields.io/badge/React-18.3.1-blue.svg?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.19-purple.svg?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4.17-06B6D4.svg?logo=tailwindcss)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-green.svg?logo=supabase)](https://supabase.com/)
[![PWA](https://img.shields.io/badge/PWA-Enabled-green.svg)](https://web.dev/progressive-web-apps/)

**Gestion simplifiée pour les PME et petits commerces** 🚀

[Caractéristiques](#-caractéristiques) • [Installation](#-installation) • [Architecture](#-architecture) • [Documentation](#-documentation)

</div>

---

## 🎯 À Propos

**BilanClair Pro** est une plateforme SaaS complète pour la **gestion commerciale et comptable** adaptée aux :
- Petits commerces et boutiques
- Restaurants et bars
- Pharmacies
- Consultants indépendants
- PME en général

### Points Forts ✨
✅ **Progressive Web App (PWA)** - Fonctionne hors ligne  
✅ **Multi-utilisateurs** - Admin + Employés  
✅ **Gestion de stocks** - Suivi produits, alertes expiration  
✅ **Ventes & Bilans** - Tracking revenu, analyses détaillées  
✅ **Dépenses** - Classification, bilans comptables  
✅ **IA Intégrée** - Chat business pour recommandations  
✅ **Code-barres** - Scanner intégré  
✅ **PDF** - Génération rapports et factures  

---

## 🚀 Installation Rapide

### Prérequis
- **Node.js** >= 18.0
- **npm** ou **bun** (bun par défaut)
- Compte **Supabase** (gratuit)

### Étapes

```bash
# 1. Cloner le repository
git clone <YOUR_GIT_URL>
cd bilan-clair-pro-main

# 2. Installer les dépendances
npm install
# ou
bun install

# 3. Configurer les variables d'environnement
cp .env.example .env.local
# Éditer .env.local avec vos clés Supabase

# 4. Lancer le serveur de développement
npm run dev
# ou
bun dev

# 5. Ouvrir http://localhost:8080
```

---

## 🏗️ Architecture

### Stack Technologique

```
Frontend
├── React 18 + TypeScript
├── Vite (Bundler)
├── React Router v7 (Routing)
├── Tailwind CSS + Shadcn/UI (UI)
├── Recharts (Graphiques)
└── Vite PWA (Progressive Web App)

State Management
├── React Context (AuthContext, ThemeContext)
├── React Query / TanStack Query (Serveur)
└── React Hook Form + Zod (Formulaires)

Backend
├── Supabase (PostgreSQL + Auth)
├── Edge Functions (Cloud Functions)
└── Real-time API

Offline
├── IndexedDB (Stockage local)
└── Service Workers (Sync)
```

### Structure du Projet

```
src/
├── components/              # Composants React
│   ├── ui/                 # Shadcn components
│   ├── auth/               # Authentification
│   ├── admin/              # Gestion administrative
│   ├── products/           # Gestion produits
│   ├── sales/              # Gestion ventes
│   ├── expenses/           # Gestion dépenses
│   ├── layout/             # Layout global
│   ├── scanner/            # Lecteur code-barres
│   ├── pdf/                # Génération PDF
│   ├── ai/                 # Intégration IA
│   └── [autres modules]
│
├── pages/                  # Pages principales
│   ├── Dashboard.tsx
│   ├── Produits.tsx
│   ├── Ventes.tsx
│   ├── Depenses.tsx
│   ├── Bilan.tsx
│   └── [autres pages]
│
├── hooks/                  # Hooks personnalisés (25+)
│   ├── useOrganization.ts
│   ├── useStock.ts
│   ├── useProduits.ts
│   ├── useVentes.ts
│   └── [autres hooks]
│
├── contexts/              # Context API
│   ├── AuthContext.tsx
│   ├── ThemeContext.tsx
│   └── EmployeeSessionContext.tsx
│
├── lib/                   # Utilitaires
│   ├── constants.ts
│   ├── offlineStorage.ts
│   ├── syncService.ts
│   ├── validations.ts
│   └── utils.ts
│
├── types/                 # Définitions TypeScript
│   ├── index.ts
│   └── subscription.ts
│
├── integrations/          # Intégrations externes
│   └── supabase/
│
├── test/                  # Tests
│   ├── setup.ts
│   ├── test-utils.tsx
│   └── [tests]
│
└── utils/                 # Formatters
```

---

## 📋 Utilisation

### Scripts Disponibles

```bash
# Développement
npm run dev              # Lancer serveur de dev (port 8080)

# Build
npm run build            # Build production
npm run build:dev        # Build mode développement

# Tests & Qualité
npm run test             # Lancer Vitest
npm run test:ui          # Vitest avec UI
npm run test:coverage    # Coverage report
npm run lint             # Vérifier ESLint

# Storybook
npm run storybook        # Lancer Storybook (port 6006)
npm run build:storybook  # Build Storybook

# Preview
npm run preview          # Preview du build
```

### Premier Lancement

1. **Créer un compte** → Page Auth.tsx
2. **Sélectionner rôle** → RoleSelection.tsx (Admin/Employee)
3. **Configurer org** → Dashboard setup
4. **Ajouter produits** → Produits.tsx
5. **Enregistrer ventes** → Ventes.tsx
6. **Analyser bilans** → Bilan.tsx

---

## 🔑 Variables d'Environnement

Voir `.env.example` pour la liste complète :

```env
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# API OpenFoodFacts (optionnel)
VITE_OPENFOODFACTS_API_URL=https://world.openfoodfacts.org/api/v0

# IA Features (optionnel)
VITE_ENABLE_AI_FEATURES=true
VITE_AI_API_KEY=your-api-key
```

---

## 🧪 Tests & Qualité de Code

### Vitest
```bash
# Lancer les tests
npm run test

# Mode watch
npm run test -- --watch

# Avec interface UI
npm run test:ui

# Coverage report
npm run test:coverage
```

### Structure des Tests
```
src/test/
├── setup.ts           # Configuration Vitest
├── test-utils.tsx     # Utilitaires de test
├── example.test.ts    # Tests exemple
components/
└── [Component].test.tsx
hooks/
└── [hook].test.ts
```

### ESLint
```bash
npm run lint
```

---

## 📚 Documentation Détaillée

### Authentification
- **Super Admin** - Accès total (email: goussileroi@gmail.com)
- **Admin** - Gestion organisation
- **Employee** - Accès limité

Voir [AUTHENTICATION.md](./docs/AUTHENTICATION.md)

### Hooks Principaux

#### Gestion Business
- `useOrganization()` - Infos organisation
- `useBusinessFeatures()` - Features disponibles
- `useFeatureAccess()` - Vérification permissions

#### Produits & Stock
- `useProduits()` - CRUD produits
- `useStock()` - Gestion stock
- `useStockAlerts()` - Alertes stock faible
- `useExpirationAlerts()` - Alertes expiration

#### Ventes & Analytics
- `useVentes()` - CRUD ventes
- `useEmployeeSales()` - Ventes employé
- `useEmployeesStats()` - Stats par employé

#### Notifications
- `useNotifications()` - Notifications système
- `usePushNotifications()` - Push notifications
- `useSaleNotifications()` - Notifications ventes

#### Sync & Offline
- `useSyncStatus()` - État sync données
- `useOnlineStatus()` - Connectivité
- `useOfflineStorage()` - Stockage local

Voir [HOOKS.md](./docs/HOOKS.md) pour documentation complète

### Composants UI (Shadcn)

Tous les composants Shadcn disponibles :
- Button, Card, Dialog, Input, Label, Select
- Tabs, Tooltip, DropdownMenu, Avatar, Badge
- Alert, Form, Calendar, DatePicker, Popover

Voir [COMPONENTS.md](./docs/COMPONENTS.md)

### API Supabase

Les tables principales :
- `users` - Utilisateurs
- `organizations` - Organisations
- `produits` - Produits
- `ventes` - Transactions ventes
- `frais_globaux` - Dépenses
- `categories` - Catégories produits
- `employees` - Employés

Voir [DATABASE.md](./docs/DATABASE.md)

---

## 🧩 Modules Principaux

### 📦 Produits
- CRUD complet
- Catégorisation
- Code-barres
- Suivi expiration
- Import OpenFoodFacts

### 💰 Ventes
- Enregistrement rapide
- Multi-employés
- Calcul marges
- Historique complet
- Génération factures PDF

### 📊 Bilans
- Chiffre d'affaires
- Marges brutes
- Total dépenses
- Résumé période
- Export PDF

### 👥 Admin
- Gestion utilisateurs
- Gestion employés
- Statistiques team
- Paramètres org
- Abonnement

### 🔔 Notifications
- Ventes en temps réel
- Alertes stock
- Alertes expiration
- Notifications push
- Notifications système

---

## 🎨 Storybook

Visualiser les composants UI en isolation :

```bash
npm run storybook
# Ouvrir http://localhost:6006
```

Voir tous les composants disponibles, leurs props, et exemples d'utilisation.

---

## 🚢 Déploiement

### Vercel (Recommandé)
```bash
# Push sur GitHub
git push origin main

# Sur Vercel Dashboard
# → Import repository
# → Ajouter variables d'env
# → Deploy
```

### Autres Options
- **Netlify** - Support PWA complet
- **Railway** - Backend Supabase
- **AWS Amplify** - Intégration AWS

Voir [DEPLOYMENT.md](./docs/DEPLOYMENT.md)

---

## 🤝 Contribution

Les contributions sont bienvenues ! 

1. Fork le projet
2. Créer branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push (`git push origin feature/AmazingFeature`)
5. Open Pull Request

### Standards de Code
- TypeScript strict
- Tests pour nouvelles features
- ESLint compliant
- Commits conventionnels

---

## 🐛 Problèmes & Support

### FAQ

**Q: Pourquoi l'app ne démarre pas ?**
- Vérifier Node.js >= 18
- Supprimer `node_modules` et refaire `npm install`
- Vérifier `.env.local` configuration

**Q: Les données ne se synchronisent pas offline ?**
- Vérifier IndexedDB dans DevTools
- Vérifier service worker enregistré
- Vérifier connectivité Supabase

**Q: Comment ajouter une nouvelle page ?**
- Créer `src/pages/MyPage.tsx`
- Ajouter route dans `App.tsx`
- Lazy load avec `React.lazy()`

Voir [TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md)

### Report d'Issues
- GitHub Issues pour bugs
- Inclure version Node.js
- Logs de console
- Étapes de reproduction

---

## 📖 Ressources

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Shadcn/UI](https://ui.shadcn.com)
- [Supabase Docs](https://supabase.com/docs)
- [Vite Guide](https://vitejs.dev/guide/)

---

## 📄 License

Proprietary - Tous droits réservés © 2024 BilanClair Pro

---

## 👨‍💼 Auteur

**BilanClair Pro Team**
- Email: support@bilanclair.pro
- Website: [www.bilanclair.pro](https://www.bilanclair.pro)

---

<div align="center">

Fait avec ❤️ pour les entrepreneurs

[⬆ Retour en haut](#-bilanclair-pro---plateforme-saas-de-gestion-commerciale)

</div>
