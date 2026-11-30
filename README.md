# TaskFlow

Application mobile de gestion de tâches (projet fil rouge — MBA2 DEV · Application Mobile & Connectée), construite de TP en TP avec Expo / React Native.

## Organisation du dépôt

Le dépôt regroupe toutes les briques du projet (monorepo) :

```
TaskFlow/
├── mobile/    ← application Expo / React Native (TP1, TP2…)
└── enonces/   ← énoncés des TP (PDF)
```

Jusqu'au TP2, l'application Expo était à la racine du dépôt. Elle a été déplacée dans `mobile/` au début du TP3, pour accueillir à côté la base de données (TP3) et l'API (TP4) sans les mélanger au projet Expo (Metro, TypeScript et ESLint analyseraient sinon aussi leurs fichiers).

## Lancer l'application mobile

Prérequis :

- Node.js **≥ 22.13** (version minimale requise par Expo SDK 58)
- L'application **Expo Go** sur un téléphone (ou un émulateur Android / simulateur iOS)

```bash
cd mobile
npm install
npx expo start
```

Scanner ensuite le QR code affiché avec Expo Go (Android) ou l'appareil photo (iOS).

Vérifications (depuis `mobile/`) :

```bash
npx expo lint      # lint
npx tsc --noEmit   # typecheck
```

## Suivi des TP

Chaque TP est développé sur sa propre branche, créée depuis le tag de fin du TP précédent, et se termine par un tag :

| TP  | Contenu                                                  | Branche | Tag       |
| --- | -------------------------------------------------------- | ------- | --------- |
| TP1 | Mise en place, composant `TacheCard`, écran d'accueil    | `main`  | `tp1-fin` |
| TP2 | State des tâches, `FlatList`, navigation Stack + Tab     | `tp2`   | `tp2-fin` |

Les énoncés sont disponibles dans `enonces/`.

## Écarts avec les énoncés

Les énoncés ont été écrits pour une ancienne version d'Expo (`App.js`, React Navigation configuré à la main, JavaScript). Le projet utilise les outils actuels recommandés par Expo, tout en conservant les noms de fichiers demandés quand c'est possible.

### Choix techniques

- **Expo SDK 58** avec le template par défaut de `create-expo-app`, qui n'a plus de `App.js` : le point d'entrée est `expo-router/entry`.
- **TypeScript** (`.tsx` / `.ts`) au lieu de JavaScript : c'est le langage par défaut du template.
- **Expo Router** pour la navigation au lieu d'une configuration manuelle de React Navigation. Expo Router est construit sur React Navigation (il en embarque les navigateurs native-stack et bottom-tabs) : on retrouve donc bien un Stack Navigator et un Tab Navigator, déclarés via des fichiers `_layout.tsx` plutôt qu'avec `createNativeStackNavigator()` / `createBottomTabNavigator()`.

### Correspondance consigne → fichier

Les chemins de l'énoncé sont relatifs au projet Expo, donc à `mobile/` dans ce dépôt.

| Consigne de l'énoncé                         | Fichier dans le projet                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `App.js` (composant racine)                  | `src/app/_layout.tsx`                                                        |
| `src/navigation/AppNavigator.js` (Tab)       | `src/app/(tabs)/_layout.tsx`                                                 |
| `src/navigation/AccueilStack.js` (Stack)     | `src/app/(tabs)/(taches)/_layout.tsx`                                        |
| `src/screens/AccueilScreen.js`               | `src/screens/AccueilScreen.tsx` (route : `src/app/(tabs)/(taches)/index.tsx`)   |
| `src/screens/AjouterScreen.js`               | `src/screens/AjouterScreen.tsx` (route : `src/app/(tabs)/(taches)/ajouter.tsx`) |
| `src/screens/DetailScreen.js`                | `src/screens/DetailScreen.tsx` (route : `src/app/(tabs)/(taches)/[id].tsx`)     |
| `src/screens/ProfilScreen.js`                | `src/screens/ProfilScreen.tsx` (route : `src/app/(tabs)/profil.tsx`)          |
| `src/components/TacheCard.js`                | `src/components/TacheCard.tsx`                                               |
| `src/styles/couleurs.js`                     | `src/styles/couleurs.ts`                                                     |

Avec Expo Router, chaque fichier de `src/app/` est une route. Les écrans restent dans `src/screens/` comme demandé, et les fichiers de route se contentent de les réexporter.

### Détails

- **State des tâches (TP2)** : centralisé dans un contexte React (`src/context/TachesContext.tsx`, hook `useTaches()`), solution proposée par l'indice de l'énoncé. Il est fourni à toute l'application depuis `src/app/_layout.tsx`.
- **Navigation vers le détail (TP2)** : `id` et `titre` sont transmis en paramètres de route (`router.push({ pathname: "/[id]", params: { id, titre } })`) et lus avec `useLocalSearchParams()` au lieu de `route.params`.
- **Installation de la navigation (TP2)** : les commandes `npm install @react-navigation/...` de l'énoncé ne sont pas nécessaires : `expo-router` (déjà inclus dans le template) fournit la navigation, et `react-native-screens` / `react-native-safe-area-context` sont déjà installés.
