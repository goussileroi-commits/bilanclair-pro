# 📚 Index Documentation - BilanClair Pro

Bienvenue dans la documentation complète de BilanClair Pro. Trouvez rapidement ce que vous cherchez.

---

## 🚀 Démarrer Rapidement

**Nouveau sur le projet ?** Commencez ici:

1. [**QUICKSTART.md**](./QUICKSTART.md) - 5 minutes pour démarrer
2. [**README_NEW.md**](./README_NEW.md) - Vue d'ensemble complète
3. [**DEPENDENCIES.md**](./DEPENDENCIES.md) - Installer les dépendances

---

## 📖 Documentation Détaillée

### Pour Développeurs

| Document | Contenu |
|----------|---------|
| [QUICKSTART.md](./QUICKSTART.md) | Démarrage en 5 minutes |
| [README_NEW.md](./README_NEW.md) | Documentation complète du projet |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Patterns, bonnes pratiques, patterns CRUD |
| [docs/HOOKS_REFACTORING.md](./docs/HOOKS_REFACTORING.md) | Hooks consolidés, guide migration |
| [docs/STORYBOOK.md](./docs/STORYBOOK.md) | Composants UI, Storybook |
| [DEPENDENCIES.md](./DEPENDENCIES.md) | Dépendances NPM |

### Fichiers Importants

| Fichier | Raison |
|---------|--------|
| `.env.example` | Variables d'environnement (copier en .env.local) |
| `package.json` | Dépendances, scripts npm |
| `vite.config.ts` | Configuration build |
| `vitest.config.ts` | Configuration tests |
| `.storybook/main.ts` | Configuration Storybook |

---

## 🎯 Par Cas d'Usage

### Je veux... Démarrer le projet
```bash
npm install
cp .env.example .env.local
npm run dev
# Voir: QUICKSTART.md
```

### Je veux... Créer un test
1. Lire: [Testing section in docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md#testing)
2. Placer fichier `.test.ts` au même niveau
3. Lancer: `npm run test`

### Je veux... Ajouter un composant UI
1. Créer `.stories.tsx` pour documenter
2. Lire: [docs/STORYBOOK.md](./docs/STORYBOOK.md)
3. Lancer: `npm run storybook`

### Je veux... Ajouter une fonctionnalité métier
1. Lire patterns: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
2. Utiliser hooks consolidés: [docs/HOOKS_REFACTORING.md](./docs/HOOKS_REFACTORING.md)
3. Suivre séparation responsabilités

### Je veux... Comprendre l'architecture
1. Lire: [README_NEW.md - Architecture](./README_NEW.md#-architecture)
2. Lire: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
3. Explorer: `src/` structure

### Je veux... Migrer vers les nouveaux hooks
1. Lire: [docs/HOOKS_REFACTORING.md](./docs/HOOKS_REFACTORING.md)
2. Remplacer progressivement
3. Tester avec: `npm run test`

### Je veux... Déployer l'app
1. Lire: [README_NEW.md - Déploiement](./README_NEW.md#-déploiement)
2. Configurer CI/CD
3. Build: `npm run build`

---

## 🔍 Index Complet

### Documentation
- [QUICKSTART.md](./QUICKSTART.md) - Quick start 5 min
- [README_NEW.md](./README_NEW.md) - Documentation complète
- [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) - Résumé modifications
- [DEPENDENCIES.md](./DEPENDENCIES.md) - Dépendances

### Architecture & Patterns
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) - Patterns, CRUD, Hooks, Tests
- [docs/HOOKS_REFACTORING.md](./docs/HOOKS_REFACTORING.md) - Hooks consolidés
- [docs/STORYBOOK.md](./docs/STORYBOOK.md) - Composants UI

### Configuration
- `.env.example` - Variables d'environnement
- `vitest.config.ts` - Tests config
- `.storybook/main.ts` - Storybook config
- `vite.config.ts` - Build config

---

## 📊 Struktura du Projet

```
BilanClair Pro/
├── QUICKSTART.md              👈 Commencer ici
├── README_NEW.md              👈 Documentation complète
├── IMPLEMENTATION_SUMMARY.md   👈 Résumé des changements
├── DEPENDENCIES.md            👈 Dépendances NPM
├── .env.example               👈 Variables (copier en .env.local)
├── 
├── src/
│   ├── pages/                 # Pages principales
│   ├── components/            # Composants réutilisables
│   ├── hooks/                 # Logique métier (⭐ NOUVEAUX hooks)
│   ├── lib/                   # Utilitaires
│   ├── types/                 # Types TypeScript
│   ├── contexts/              # Context API
│   ├── integrations/          # Intégrations (Supabase)
│   └── test/                  # Tests et fixtures (⭐ NOUVEAU)
│
├── docs/
│   ├── ARCHITECTURE.md        # Patterns & best practices
│   ├── HOOKS_REFACTORING.md   # Migration hooks (⭐ NOUVEAU)
│   ├── STORYBOOK.md           # Composants UI (⭐ NOUVEAU)
│   └── [autres docs]
│
├── .storybook/                # Configuration Storybook (⭐ NOUVEAU)
│   ├── main.ts
│   └── preview.ts
│
├── vitest.config.ts           # Configuration Vitest (⭐ NOUVEAU)
├── package.json               # Dependencies & scripts
├── tsconfig.json              # TypeScript config
└── README.md                  # README original
```

---

## 🎓 Apprentissage Progressif

### Niveau 1: Débutant
1. [QUICKSTART.md](./QUICKSTART.md) - 5 min
2. Lancer l'app: `npm run dev`
3. Explorer `src/pages/`
4. Lire [README_NEW.md](./README_NEW.md)

### Niveau 2: Intermédiaire
1. Lire [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
2. Créer premier test: `npm run test`
3. Ajouter story Storybook: `npm run storybook`
4. Utiliser nouveaux hooks

### Niveau 3: Avancé
1. Maîtriser patterns: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
2. Optimiser performance
3. Contribuer architecture
4. Configurer CI/CD

---

## 🔗 Liens Rapides

### Ressources Officielles
- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vitest Documentation](https://vitest.dev/)
- [Storybook Documentation](https://storybook.js.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Supabase Docs](https://supabase.com/docs)

### Outils
- [Vite](https://vitejs.dev/)
- [React Router](https://reactrouter.com/)
- [React Query](https://tanstack.com/query/latest)
- [Zod](https://zod.dev/)
- [React Hook Form](https://react-hook-form.com/)

---

## ❓ Questions Fréquentes

**Q: Comment installer les dépendances?**
A: `npm install` puis `npm run dev`
Voir: [DEPENDENCIES.md](./DEPENDENCIES.md)

**Q: Comment écrire un test?**
A: Créer `.test.ts` file et lancer `npm run test`
Voir: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md#testing)

**Q: Comment ajouter un composant?**
A: Créer composant et `.stories.tsx` pour Storybook
Voir: [docs/STORYBOOK.md](./docs/STORYBOOK.md)

**Q: Comment utiliser les nouveaux hooks?**
A: Utiliser `useProducts`, `useSales`, `useExpenses`
Voir: [docs/HOOKS_REFACTORING.md](./docs/HOOKS_REFACTORING.md)

**Q: Comment configurer l'env?**
A: Copier `.env.example` en `.env.local`
Voir: [DEPENDENCIES.md](./DEPENDENCIES.md)

**Q: Où trouver la structure du projet?**
A: Voir `docs/` et [README_NEW.md - Architecture](./README_NEW.md#-architecture)

---

## 📞 Support & Aide

### Documentation
- 📖 Lire les fichiers `.md` correspondants
- 🔍 Utiliser Ctrl+F pour chercher
- 📚 Consulter ressources officielles

### Débogage
1. Lancer linter: `npm run lint`
2. Vérifier tests: `npm run test`
3. Consulter documentation
4. Vérifier `.env.local`

---

## ✅ Checklist Onboarding

- [ ] Lire [QUICKSTART.md](./QUICKSTART.md)
- [ ] Installer: `npm install`
- [ ] Configurer `.env.local`
- [ ] Lancer: `npm run dev`
- [ ] Lancer tests: `npm run test`
- [ ] Lancer Storybook: `npm run storybook`
- [ ] Lire [README_NEW.md](./README_NEW.md)
- [ ] Lire [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- [ ] Créer premier test
- [ ] Créer premier composant + story

---

## 🎉 Prêt à Démarrer?

**Commencez par:**

```bash
# 1. Installer
npm install

# 2. Configurer
cp .env.example .env.local
# Éditer .env.local avec vos clés

# 3. Démarrer
npm run dev

# Puis consultez:
# - QUICKSTART.md pour les bases
# - README_NEW.md pour la doc complète
# - docs/ARCHITECTURE.md pour les patterns
```

**Bon développement! 🚀**

---

*Dernière mise à jour: 1 Février 2026*
*Index Documentation v1.0*
