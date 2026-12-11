# TaskFlow — application mobile

Application mobile de gestion de tâches du projet fil rouge (MBA2 DEV · Application Mobile & Connectée), construite avec Expo SDK 58, React Native, Expo Router et TypeScript. Les données sont stockées par l'API du dossier [`api/`](../api/README.md).

Chaque utilisateur crée un compte, se connecte, puis gère ses propres tâches : catégorie, échéance avec rappel, lieu, photo. La liste se met à jour en temps réel entre ses appareils, et se rafraîchit en secouant le téléphone.

## Installation

Prérequis :

- Node.js **≥ 22.13** (version minimale d'Expo SDK 58)
- L'application **Expo Go** (SDK 58) sur un téléphone Android ou iOS, ou un émulateur
- L'API et la base lancées (voir le [README de l'API](../api/README.md#installation)), et le téléphone sur le même réseau Wi-Fi que l'ordinateur

```bash
cd mobile
npm install
npx expo start
```

Scanner le QR code avec Expo Go (Android) ou l'appareil photo (iOS), puis se connecter avec un compte de test (`antoine@example.com` / `antoine123`, `camille@example.com` / `camille123`) ou créer un compte.

L'application joint l'API sur le port 3000 de l'ordinateur qui fait tourner `npx expo start` : son adresse IP est déduite de celle du serveur Expo, sans configuration. Si l'API est injoignable (arrêtée, autre réseau, pare-feu), les écrans affichent l'adresse utilisée et un bouton « Réessayer ».

### Commandes

| Commande                 | Rôle                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `npx expo start`         | Serveur de développement                                                               |
| `npx expo lint`          | ESLint                                                                                 |
| `npx tsc --noEmit`       | Vérification des types                                                                 |
| `npx expo-doctor`        | Vérification des dépendances et de la configuration                                     |
| `npm run api:types`      | Régénère `types.gen.ts` à partir de `../api/openapi.json`, après un changement de l'API |

## Architecture

```
mobile/
├── app.json                 ← configuration Expo (permissions, plugins)
├── types.gen.ts             ← types des requêtes et réponses, générés depuis la spec OpenAPI de l'API
└── src/
    ├── app/                 ← routes (Expo Router) : chaque fichier est un écran ou un layout
    │   ├── _layout.tsx      ← racine : session, navigation conditionnelle, ErrorBoundary
    │   ├── (auth)/          ← accessibles déconnecté : connexion, inscription
    │   └── (tabs)/          ← accessibles connecté : onglets Tâches et Profil
    │       ├── (taches)/    ← pile : liste (index), ajouter, détail ([id])
    │       └── profil.tsx
    ├── screens/             ← contenu des écrans, réexporté par les routes
    ├── components/          ← TacheCard, BlocPhoto, BlocLieu, ChampEcheance, ErrorBoundary…
    ├── hooks/               ← useSession, useTempsReel, useSecousse, useOuvertureNotification
    ├── services/            ← api (client HTTP), session (SecureStore), notifications, permissions
    ├── styles/              ← couleurs.ts, styles des formulaires de connexion
    └── utils/               ← dates, lieu (distance de Haversine), compression des photos
```

### Navigation

```
Racine (Stack)
├── (auth) — si déconnecté          ├── (tabs) — si connecté (onglets)
│   ├── connexion                   │   ├── Tâches (Stack) : liste → ajouter, détail
│   └── inscription                 │   └── Profil
```

Le layout racine choisit le groupe selon la session (`Stack.Protected` d'Expo Router). Après la connexion, la déconnexion ou l'expiration du token, Expo Router bascule de lui-même vers le groupe devenu accessible et retire l'autre de l'historique : le bouton « Retour » ne ramène jamais sur un écran protégé. L'écran de démarrage reste affiché le temps de relire la session, pour ne pas montrer un instant la connexion à un utilisateur déjà connecté.

### Session et appels à l'API

- **`useSession`** (`src/hooks/useSession.tsx`) : contexte React partagé par toute l'application, avec la session (`token` + `utilisateur`), `connecter()` et `deconnecter()`.
- **SecureStore** (`src/services/session.ts`) : la session est rangée dans le stockage chiffré du téléphone (Keychain sur iOS, Keystore sur Android), et survit à la fermeture de l'application. Une session dont le token a expiré est ignorée au lancement.
- **Client API** (`src/services/api.ts`) : openapi-fetch, typé par `types.gen.ts`. Un middleware ajoute `Authorization: Bearer <token>` à chaque requête (l'« intercepteur » de l'énoncé). Si l'API refuse le token (401), l'application déconnecte l'utilisateur et l'écran de connexion explique que la session a expiré.
- **Erreurs** : chaque fonction du service renvoie `[résultat, null]` ou `[null, code d'erreur]`, et `messageErreur(code)` donne le message à afficher. Les écrans gèrent trois états : chargement, erreur (message et bouton « Réessayer ») et succès. Une erreur imprévue de rendu est rattrapée par l'`ErrorBoundary` du layout racine, qui propose de réessayer au lieu de fermer l'application.

## Fonctionnalités

| Écran       | Ce qu'on y fait                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| Connexion   | Email et mot de passe ; lien vers l'inscription                                                                   |
| Inscription | Nom, email, mot de passe et confirmation (vérifiés avant l'envoi) ; le compte est connecté directement          |
| Tâches      | Liste des tâches, tirée vers le bas ou secouée pour la rafraîchir ; suppression confirmée par une alerte          |
| Ajouter     | Titre, description, catégorie, échéance (rappel 1 h avant), lieu actuel avec adresse                              |
| Détail      | Toutes les informations ; marquer terminée ou à faire ; photo (appareil ou galerie) ; lieu et distance            |
| Profil      | Nom, email, nombre de tâches terminées ; déconnexion confirmée par une alerte                                     |

- **Permissions** : position, appareil photo et notifications sont demandées au moment où elles servent (appui sur un bouton, choix d'une échéance), jamais au lancement. Un refus ne bloque pas l'action : la tâche est enregistrée sans lieu, la photo peut venir de la galerie, l'échéance est gardée sans rappel. Si la permission a été refusée définitivement, l'alerte propose d'ouvrir les réglages.
- **Photo** : redimensionnée à 1280 px de large et compressée en JPEG avant l'envoi.
- **Rappels** : notifications locales programmées sur le téléphone 1 heure avant l'échéance, annulées quand la tâche est terminée ou supprimée, reprogrammées si elle repasse « à faire ». Toucher un rappel ouvre le détail de la tâche, que l'application soit ouverte, en arrière-plan ou fermée. La déconnexion annule tous les rappels du téléphone.
- **Temps réel** : un WebSocket authentifié par le token reçoit les créations, modifications et suppressions faites sur les autres appareils du même utilisateur. Il se reconnecte avec un délai croissant (1 s, 2 s, 4 s… 30 s au plus) et recharge la liste quand la connexion revient.
- **Secousse** : l'accéléromètre n'est écouté que lorsque la liste est affichée ; un anti-rebond d'une seconde évite les rafraîchissements en rafale.

## Limites

- **Expo Go sur Android** ([expo/expo#53907](https://github.com/expo/expo/issues/53907)) : le canal de notification « rappels » ne peut pas être créé. Les rappels passent alors par le canal par défaut : ils arrivent dans le volet, mais sans bannière. Un build de développement devrait éviter le problème (non testé).
- **Rappels propres au téléphone** : ils sont programmés par l'appareil qui crée la tâche ou choisit l'échéance. Une tâche créée sur un autre appareil n'a pas de rappel sur celui-ci, et une réinstallation de l'application les perd.
- **Session de 2 heures** : il n'y a pas de renouvellement automatique du token ; il faut ensuite se reconnecter.
- **Réseau local non chiffré** : en développement, l'application parle à l'API en HTTP et `ws://` (voir les [limites de l'API](../api/README.md#limites)).
- **Pas de modification du contenu d'une tâche** : l'application permet de la marquer terminée ou à faire, d'y joindre une photo et de la supprimer, mais pas de changer son titre, sa description, sa catégorie ou son échéance (l'API le permet).
- **Pas de version web** : l'API n'autorise pas les navigateurs (CORS), et SecureStore n'existe pas sur le web.
- **Mini-carte** : le détail affiche l'adresse, les coordonnées et la distance, mais pas de carte (il faudrait une bibliothèque de cartes).
