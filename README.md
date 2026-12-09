# VIBE

**Find your people. Create your world.**

VIBE est une plateforme sociale internationale destinée aux jeunes de **15 à 30 ans**, conçue avec une direction artistique **Neo-Social** (mode sombre par défaut, mode clair disponible) et structurée autour de trois piliers complémentaires dans une Progressive Web App (PWA) responsive et bilingue (FR / EN).

> **État actuel (Phase 1)** : interface navigable complète et logique métier client-side avec données de démonstration persistées localement (`localStorage`).

## Fonctionnalités

- **SIDEQUEST** : quêtes quotidiennes, hebdomadaires, globales et entre amis, création de missions, validation avec gain d'XP, courbe de progression par niveaux et badges de réussite.
- **VIBE** : fil social par communautés, compositeur de publications, découverte et adhésion aux communautés, réactions, commentaires, signalement et blocage d'utilisateurs.
- **UNFILTERED** : Question du jour, sondages interactifs avec calcul en direct des pourcentages, discussions modérées et filtrage automatique des contenus `18-30` pour les comptes `15-17` ans.
- **Profil & Protection des mineurs (15–17 ans)** : changement de profil démo (Standard `18-30`, Mineur protégé `15-17`, Admin), politique de messagerie restreinte pour les mineurs, gestion des centres d'intérêt et des comptes bloqués.
- **Administration & Modération** : file de traitement des signalements, suspension/réactivation de comptes, archivage de quêtes, restauration de contenus masqués et journal d'audit.
- **PWA & Internationalisation** : installation sur mobile/desktop (`PWAInstallPrompt`, `PWAInstallCard`), fonctionnement hors ligne via Service Worker (`vite-plugin-pwa`) et interface bilingue Français / Anglais.

## Installation

Prérequis : Node.js 20+ (ou Bun).

```bash
npm install
npm run dev
```

L'application est ensuite accessible sur `http://localhost:3000`.

## Scripts disponibles

- `npm run dev` — Lance le serveur de développement Vite sur le port `3000`.
- `npm run build` — Génère le bundle de production et le Service Worker PWA dans `dist/`.
- `npm run preview` — Prévisualise le build de production localement.
- `npm run lint` — Vérifie le typage TypeScript strict (`tsc --noEmit`).
- `npm test` — Exécute la suite de tests unitaires avec Vitest (`vitest run`).
- `npm run clean` — Supprime les dossiers de build générés.

## Structure des dossiers

```text
├── public/                 # Icônes PWA (SVG, PNG 180/192/512 et maskable)
├── src/
│   ├── assets/images/      # Visuels éditoriaux générés localement
│   ├── components/
│   │   ├── admin/          # Console d'administration et modération (AdminView)
│   │   ├── layout/         # Barre de navigation et panneau contextuel
│   │   ├── modals/         # Modales de création et de signalement
│   │   ├── pillars/        # Vues SIDEQUEST, VIBE et UNFILTERED
│   │   ├── profile/        # Vue Profil et protections 15-17 ans
│   │   ├── pwa/            # Invite d'installation, guide mobile et bannière hors ligne
│   │   └── ui/             # Composants UI réutilisables (SafeImage)
│   ├── data/               # Jeu de données de démonstration bilingue
│   ├── hooks/              # Hooks PWA et connectivité (usePWAInstall, useOnlineStatus)
│   ├── i18n/               # Dictionnaire et hook de traduction FR / EN
│   ├── logic/              # Règles métier pures et tests unitaires Vitest
│   ├── services/           # Store d'état local (useVibeStore)
│   ├── types/              # Définitions TypeScript du domaine
│   ├── App.tsx             # Point d'entrée applicatif et routage des piliers
│   ├── index.css           # Tokens Tailwind v4 et palette Neo-Social
│   └── main.tsx            # Montage React
├── index.html              # Métadonnées PWA, polices Space Grotesk / Inter / JetBrains Mono
├── package.json
├── tsconfig.json
└── vite.config.ts          # Configuration Vite, Tailwind et VitePWA
```
