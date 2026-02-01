# 🚀 Guide de Démarrage Rapide - BilanClair Pro

## Installation (5 minutes)

### 1. Prérequis
```bash
# Vérifier Node.js
node --version  # >= 18.0

# Ou avec Bun (recommandé)
bun --version
```

### 2. Cloner & Installer
```bash
git clone <YOUR_GIT_URL>
cd bilan-clair-pro-main/bilan-clair-pro-main

# Installer dépendances
npm install
# ou
bun install
```

### 3. Configurer l'environnement
```bash
# Créer fichier .env.local
cp .env.example .env.local

# Éditer .env.local avec vos variables:
# VITE_SUPABASE_URL=...
# VITE_SUPABASE_ANON_KEY=...
```

### 4. Lancer l'app
```bash
npm run dev
# Ouvrir http://localhost:8080
```

✅ Fait ! L'app démarre.

---

## Premiers Pas

### Compte Démo
- **Email**: demo@example.com
- **Mot de passe**: Demo123!
- **Rôle**: Admin

### Actions Rapides
1. **Ajouter un produit** → Menu Produits → "+ Nouveau"
2. **Enregistrer une vente** → Menu Ventes → "+ Vendre"
3. **Voir bilans** → Menu Bilan → Période

---

## Commandes Essentielles

```bash
# Développement
npm run dev              # Serveur local
npm run build            # Build prod
npm run lint             # Vérifier code

# Tests
npm run test             # Lancer tests
npm run test:coverage    # Coverage report

# Storybook
npm run storybook        # Voir composants

# PWA
# Actuellement testé sur http://localhost:8080
# Installer comme app: Menu navigateur → "Installer"
```

---

## Structure Clé

```
src/
├── pages/              # Pages principales
├── components/         # Composants réutilisables
├── hooks/              # Logique métier
├── lib/                # Utilitaires
├── types/              # Définitions TypeScript
└── test/               # Tests & fixtures
```

---

## Points Importants

⚠️ **Avant de committer:**
```bash
npm run lint
npm run test
```

📖 **Documentation détaillée:**
- [README_NEW.md](../README_NEW.md) - Documentation complète
- [docs/HOOKS_REFACTORING.md](../docs/HOOKS_REFACTORING.md) - Migration hooks
- [docs/STORYBOOK.md](../docs/STORYBOOK.md) - Composants UI

🔐 **Sécurité:**
- Ne JAMAIS committer `.env.local`
- Utiliser `.env.example` pour les variables publiques

---

## Dépannage

**Port 8080 déjà utilisé?**
```bash
npm run dev -- --port 3000
```

**Erreur Supabase?**
- Vérifier `.env.local` valide
- Vérifier connexion internet

**Tests échouent?**
```bash
npm run test -- --reporter=verbose
```

---

## Besoin d'aide?

- 📚 Voir la documentation dans `docs/`
- 🐛 Vérifier les issues GitHub
- 💬 Demander à l'équipe

Bon développement! 🎉
