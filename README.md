# TaskFlow

Application mobile de gestion de tâches (projet fil rouge — MBA2 DEV · Application Mobile & Connectée), construite de TP en TP avec Expo / React Native.

## Organisation du dépôt

Le dépôt regroupe toutes les briques du projet (monorepo) :

```
TaskFlow/
├── compose.yaml  ← base MySQL locale via Docker
├── api/          ← API REST taskflow-api (TP4)
├── database/     ← scripts SQL et schéma de la base (TP3)
├── mobile/       ← application Expo / React Native (TP1, TP2…)
├── reponses/     ← réponses aux questions des TP (TP5)
└── enonces/      ← énoncés des TP (PDF)
```

Jusqu'au TP2, l'application Expo était à la racine du dépôt. Elle a été déplacée dans `mobile/` au début du TP3, pour accueillir à côté la base de données (TP3) et l'API (TP4) sans les mélanger au projet Expo (Metro, TypeScript et ESLint analyseraient sinon aussi leurs fichiers).

## Lancer l'application mobile

Prérequis :

- Node.js **≥ 22.13** (version minimale requise par Expo SDK 58)
- L'application **Expo Go** sur un téléphone (ou un émulateur Android / simulateur iOS)
- L'API lancée (voir [Lancer l'API](#lancer-lapi)), et le téléphone connecté au même réseau Wi-Fi que l'ordinateur

```bash
cd mobile
npm install
npx expo start
```

Scanner ensuite le QR code affiché avec Expo Go (Android) ou l'appareil photo (iOS).

L'application contacte l'API sur le port 3000 de l'ordinateur qui fait tourner `npx expo start`, via son adresse IP sur le réseau local (déduite automatiquement de l'adresse du serveur Expo, aucune configuration n'est nécessaire). Si l'API est injoignable (API arrêtée, autre réseau, pare-feu bloquant le port 3000), les écrans affichent l'adresse utilisée et un bouton « Réessayer ».

Vérifications (depuis `mobile/`) :

```bash
npx expo lint      # lint
npx tsc --noEmit   # typecheck
```

Après une modification des routes de l'API : `npm run openapi` dans `api/`, puis `npm run api:types` dans `mobile/` pour régénérer `types.gen.ts` (les types des requêtes et réponses de l'API, utilisés par `src/services/api.ts`).

## Lancer la base de données

Prérequis : Docker avec Docker Compose. Pas besoin d'installer MySQL en local.

```bash
docker compose up -d
```

Au premier démarrage, MySQL 8.4 crée la base `taskflow` et exécute `database/schema.sql`, `database/data.sql` puis `database/tp5.sql` (colonnes ajoutées au TP5). Les données sont conservées dans un volume Docker entre deux redémarrages.

| Paramètre       | Valeur                                         |
| --------------- | ---------------------------------------------- |
| Hôte / port     | `127.0.0.1:3306` (accessible depuis la machine uniquement) |
| Base            | `taskflow`                                     |
| Utilisateur     | `taskflow` / `taskflow` (droits sur la base `taskflow`) |
| Administrateur  | `root` / `root`                                |

Ouvrir un client MySQL dans le conteneur :

```bash
docker compose exec mysql mysql -utaskflow -ptaskflow --default-character-set=utf8mb4 taskflow
```

Le client `mysql` de l'image Docker se connecte en `latin1` par défaut : sans `--default-character-set=utf8mb4`, les accents sont mal affichés et mal enregistrés. Pour la même raison, chaque script SQL commence par `SET NAMES utf8mb4`.

Exécuter les requêtes du TP3 et régénérer l'export des résultats (sur une base fraîche, puisque les requêtes 8 à 10 modifient les données et la structure ; `--wait` attend que la base soit prête avant de lancer les requêtes) :

```bash
docker compose down -v && docker compose up -d --wait
docker compose exec -T mysql mysql -utaskflow -ptaskflow --default-character-set=utf8mb4 --table -vvv --skip-comments taskflow \
  < database/requetes.sql > database/resultats.txt
```

Repartir d'une base propre : `docker compose down -v` supprime le volume, et les scripts d'initialisation sont réexécutés au prochain `up`.

Mettre à jour une base créée avant le TP5 sans la vider (à lancer une seule fois) :

```bash
docker compose exec -T mysql mysql -utaskflow -ptaskflow --default-character-set=utf8mb4 taskflow < database/tp5.sql
```

## Lancer l'API

Prérequis : Node.js ≥ 22.13 et la base de données lancée (voir ci-dessus).

```bash
cd api
npm install
npm run dev
```

L'API écoute sur le port 3000, sur toutes les interfaces : le téléphone la joint via l'adresse IP de l'ordinateur sur le réseau local. La documentation interactive (Swagger UI) est disponible sur http://localhost:3000/docs. Le même port accepte les connexions WebSocket sur `/ws` (temps réel) et sert les photos envoyées sous `/uploads/`.

La configuration est lue dans `.env.example` (valeurs par défaut pour le développement), puis dans `.env` s'il existe (non versionné) : pour changer une valeur, `cp .env.example .env` puis modifier `.env`.

| Commande               | Rôle                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`          | Démarre l'API et la redémarre à chaque modification                                     |
| `npm run test:curl`    | Teste les 5 endpoints avec curl (API démarrée, base fraîche) et écrit `resultats-tests.txt` |
| `npm run openapi`      | Régénère `openapi.json` à partir des schémas des routes                                 |
| `npm run lint`         | Lint                                                                                   |
| `npm run typecheck`    | Typecheck                                                                              |

## Suivi des TP

Chaque TP est développé sur sa propre branche, créée depuis le tag de fin du TP précédent, et se termine par un tag :

| TP  | Contenu                                                  | Branche | Tag       |
| --- | -------------------------------------------------------- | ------- | --------- |
| TP1 | Mise en place, composant `TacheCard`, écran d'accueil    | `main`  | `tp1-fin` |
| TP2 | State des tâches, `FlatList`, navigation Stack + Tab     | `tp2`   | `tp2-fin` |
| TP3 | Base MySQL : schéma, données de test, requêtes SQL      | `tp3`   | `tp3-fin` |
| TP4 | API REST `taskflow-api`, application connectée à l'API  | `tp4`   | `tp4-fin` |
| TP5 | Lieu, photo, rappel, secousse, temps réel (WebSocket)    | `tp5`   | `tp5-fin` |

Les énoncés sont disponibles dans `enonces/`.

## Écarts avec les énoncés

### Application mobile (TP1, TP2)

Les énoncés ont été écrits pour une ancienne version d'Expo (`App.js`, React Navigation configuré à la main, JavaScript). Le projet utilise les outils actuels recommandés par Expo, tout en conservant les noms de fichiers demandés quand c'est possible.

#### Choix techniques

- **Expo SDK 58** avec le template par défaut de `create-expo-app`, qui n'a plus de `App.js` : le point d'entrée est `expo-router/entry`.
- **TypeScript** (`.tsx` / `.ts`) au lieu de JavaScript : c'est le langage par défaut du template.
- **Expo Router** pour la navigation au lieu d'une configuration manuelle de React Navigation. Expo Router est construit sur React Navigation (il en embarque les navigateurs native-stack et bottom-tabs) : on retrouve donc bien un Stack Navigator et un Tab Navigator, déclarés via des fichiers `_layout.tsx` plutôt qu'avec `createNativeStackNavigator()` / `createBottomTabNavigator()`.

#### Correspondance consigne → fichier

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
| `src/services/api.js` (TP4)                  | `src/services/api.ts`                                                        |

Avec Expo Router, chaque fichier de `src/app/` est une route. Les écrans restent dans `src/screens/` comme demandé, et les fichiers de route se contentent de les réexporter.

#### Détails

- **State des tâches (TP2)** : centralisé dans un contexte React (`src/context/TachesContext.tsx`, hook `useTaches()`), solution proposée par l'indice de l'énoncé. Il est fourni à toute l'application depuis `src/app/_layout.tsx`. Ce contexte a été supprimé au TP4, comme demandé : les écrans lisent désormais les tâches depuis l'API.
- **Navigation vers le détail (TP2)** : `id` et `titre` sont transmis en paramètres de route (`router.push({ pathname: "/[id]", params: { id, titre } })`) et lus avec `useLocalSearchParams()` au lieu de `route.params`.
- **Installation de la navigation (TP2)** : les commandes `npm install @react-navigation/...` de l'énoncé ne sont pas nécessaires : `expo-router` (déjà inclus dans le template) fournit la navigation, et `react-native-screens` / `react-native-safe-area-context` sont déjà installés.

### Base de données (TP3)

L'énoncé prévoit un client MySQL installé en local (ligne de commande ou MySQL Workbench). MySQL tourne ici dans Docker (`compose.yaml`), et les requêtes sont exécutées avec le client en ligne de commande du conteneur.

| Livrable de l'énoncé                                    | Fichier                                                    |
| ------------------------------------------------------- | ---------------------------------------------------------- |
| `schema.sql` (les 3 `CREATE TABLE`)                     | `database/schema.sql`                                      |
| `data.sql` (les `INSERT` de test)                       | `database/data.sql`                                        |
| `requetes.sql` (les 10 requêtes, commentées)            | `database/requetes.sql`                                    |
| Capture ou export du résultat de chaque requête         | `database/resultats.txt` (export du client `mysql`)        |
| Schéma des 3 tables et de leurs relations               | `database/SCHEMA.md` (diagramme Mermaid, affiché par GitHub) |

- **Jeu de données** : 2 utilisateurs, 4 catégories et 12 tâches (8 terminées, 4 à faire). Les dates de création sont explicites, pour que les tris par date soient significatifs.
- **Mots de passe** : stockés sous forme de hash bcrypt, en prévision de l'authentification du TP6 (`antoine@example.com` / `antoine123`, `camille@example.com` / `camille123`).
- **Encodage** : la base est en `utf8mb4`, et chaque script commence par `SET NAMES utf8mb4` pour que les accents soient correctement enregistrés quel que soit le client utilisé.
- **Colonne `priorite`** : ajoutée par la requête 10 (`ALTER TABLE`) comme demandé, et non directement dans `schema.sql`.
- **Requêtes 8 et 9** : chaque modification est accompagnée d'un `SELECT` de vérification (après l'`UPDATE`, avant le `DELETE`), et la requête 10 est suivie d'un `DESCRIBE taches`.

### API (TP4)

Le professeur a autorisé un autre framework qu'Express. L'API reprend les fichiers demandés par l'énoncé, avec des outils actuels :

| Énoncé                       | Dans le projet                                       | Pourquoi                                                                                       |
| ---------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Express                      | Fastify 5                                            | Plus performant, bien typé, validation et sérialisation intégrées                             |
| JavaScript                   | TypeScript                                           | Comme l'application mobile                                                                     |
| nodemon                      | `tsx watch`                                          | Exécute le TypeScript directement et redémarre à chaque modification                           |
| dotenv                       | `--env-file-if-exists` (intégré à Node.js)           | Plus besoin de dépendance pour lire `.env`                                                     |
| cors                         | aucun                                                | CORS ne concerne que les navigateurs : l'application mobile n'en a pas besoin (voir plus bas)  |
| Validation manuelle          | Schémas zod                                          | Valident les requêtes (400 automatique) et produisent la spec OpenAPI                          |
| Postman ou curl              | `scripts/tester-api.sh` → `resultats-tests.txt`      | Tests curl reproductibles, exportés comme les résultats SQL du TP3                             |

| Livrable de l'énoncé                  | Fichier                                                                                         |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Dossier `taskflow-api`                | `api/` (`"name": "taskflow-api"` dans `package.json`), dans le même dépôt que l'application     |
| `server.js`                           | `api/src/server.ts` (démarrage) et `api/src/app.ts` (plugins, routes, gestion des erreurs)      |
| `db.js`                               | `api/src/db.ts` (pool `mysql2`)                                                                 |
| `routes/taches.js`                    | `api/src/routes/taches.ts` (les 5 endpoints)                                                    |
| `.env` (non versionné)                | `api/.env` est ignoré par Git, `api/.env.example` est versionné                                 |
| Captures Postman ou curl              | `api/resultats-tests.txt`                                                                       |

- **Organisation (« MVC »)** : les routes (`src/routes/`) jouent le rôle de contrôleurs (validation, codes HTTP), et les repositories (`src/repositories/`) celui du modèle : tout le SQL y est regroupé, sous forme de requêtes préparées (`pool.execute(sql, [valeurs])`, avec des `?`).
- **Endpoint supplémentaire** : `GET /api/categories` alimente le choix de la catégorie dans le formulaire d'ajout.
- **Utilisateur** : en attendant l'authentification (TP6), les tâches créées sont attribuées à l'utilisateur 1.
- **`PUT /api/taches/:id`** : seuls les champs envoyés sont modifiés, ce qui permet d'envoyer uniquement `{ "terminee": true }` comme le demande l'énoncé.
- **`DELETE /api/taches/:id`** : répond `204 No Content`.
- **Erreurs** : toujours au format `{ "code": "...", "message": "..." }` (par exemple `TACHE_INTROUVABLE`, `REQUETE_INVALIDE`).
- **CORS** : sans le package `cors`, l'API n'autorise aucun site web à lire ses réponses (c'est le comportement par défaut des navigateurs). L'application native n'est pas concernée, mais la version web d'Expo (`npx expo start --web`, servie sur un autre port) ne peut donc pas joindre l'API.

### Connexion de l'application à l'API (TP4)

| Énoncé                                   | Dans le projet                                                  | Pourquoi                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| axios                                    | openapi-fetch                                                   | Client basé sur `fetch`, typé à partir de la spec OpenAPI de l'API : routes, paramètres, corps et réponses (y compris les codes d'erreur) sont vérifiés par TypeScript |
| `src/services/api.js`                    | `src/services/api.ts`                                           | TypeScript, comme le reste de l'application                                                           |
| `baseURL` avec l'adresse IP locale       | IP déduite de l'adresse du serveur Expo (`Constants.expoConfig.hostUri`) | Fonctionne sur n'importe quel réseau sans modifier le code                                    |

- **Types générés** : `mobile/types.gen.ts` est généré à partir de `api/openapi.json` par openapi-typescript (`npm run api:types`) et versionné. openapi-typescript n'accepte officiellement que TypeScript 5, alors qu'Expo SDK 58 utilise TypeScript 6 : un `overrides` dans `package.json` lui fait utiliser celui du projet.
- **Service API** : en plus de `getTaches`, `creerTache`, `modifierTache` et `supprimerTache`, il exporte `getTache` (écran de détail) et `getCategories` (formulaire d'ajout). Chaque fonction renvoie `[résultat, null]` ou `[null, code d'erreur]` au lieu de lever une exception, et `messageErreur(code)` donne le message à afficher. Une requête sans réponse après 10 secondes est abandonnée (code `RESEAU_INDISPONIBLE`).
- **Chargement, erreur, succès** : gérés sur chaque écran qui lit des données (accueil, détail, ajout pour les catégories, profil), avec un indicateur de chargement puis un message d'erreur et un bouton « Réessayer » (`src/components/EtatChargement.tsx`). Les envois (ajout, bascule terminée/à faire) affichent un indicateur dans le bouton, et une `Alert.alert` en cas d'échec ; la suppression affiche aussi une alerte si elle échoue.
- **Rafraîchissement** : l'accueil et le profil rechargent leurs données à chaque retour sur l'écran (`useFocusEffect`) ; l'accueil peut aussi être rafraîchi en tirant la liste vers le bas.
- **Formulaire d'ajout** : la catégorie se choisit parmi celles de la base (facultative, un second appui la désélectionne) au lieu d'être saisie librement, et une description facultative peut être ajoutée.
- **Profil** : les statistiques ne portent que sur les tâches de l'utilisateur 1, à qui l'API attribue les nouvelles tâches en attendant l'authentification (TP6).

### Fonctionnalités connectées (TP5)

Les réponses aux questions de l'énoncé sont dans `reponses/TP5.md`.

| Énoncé                                       | Dans le projet                                                       | Pourquoi                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npm install multer ws`                      | `@fastify/multipart`, `@fastify/websocket`, `@fastify/static`        | Équivalents Fastify (le second s'appuie sur `ws`) ; `@fastify/static` sert le dossier `/uploads`     |
| Colonnes ajoutées à `taches`                 | `database/tp5.sql` (`ALTER TABLE`)                                    | `schema.sql` reste celui du TP3 ; le script s'exécute aussi sur une base neuve (voir plus haut)      |
| `src/services/permissions.js`                | `src/services/permissions.ts`                                        | TypeScript                                                                                          |
| Photo jointe avec `{ uri, name, type }`      | `File` d'`expo-file-system` ajouté au `FormData`                      | Avec le SDK 58, le `fetch` global est celui d'Expo (`expo/fetch`), qui refuse l'objet `{ uri, name, type }` |
| AsyncStorage                                 | `@react-native-async-storage/async-storage`                         | Installé avec `npx expo install`, comme les autres modules                                          |
| Champ « échéance »                           | `DateTimePicker` d'`@expo/ui`                                        | Sélecteur recommandé par le SDK 58 (inclus dans Expo Go) ; Android enchaîne un dialogue date puis heure |

- **Lieu (partie 2)** : `POST /api/taches` accepte `latitude`, `longitude` et `adresse` (les deux coordonnées, ou aucune). Le détail affiche l'adresse, les coordonnées et la distance (formule de Haversine, `src/utils/lieu.ts`) dans `src/components/BlocLieu.tsx`. La distance s'affiche d'office si la position est déjà autorisée ; sinon le bouton « Utiliser ma position actuelle » la demande. La mini-carte des captures n'est pas reproduite (elle demanderait une bibliothèque de cartes, et la consigne ne porte que sur l'adresse et la distance).
- **Photo (partie 3)** : `POST /api/taches/:id/photo` (champ `photo`, JPEG, PNG ou WebP, 5 Mo au plus) renvoie la tâche mise à jour. Le fichier est écrit au fil de l'eau dans `api/uploads/` (non versionné) sous un nom aléatoire, et servi sous `/uploads/`. Une photo remplacée, ou celle d'une tâche supprimée, est effacée du disque. Erreurs : `PHOTO_MANQUANTE` (400), `PHOTO_TROP_LOURDE` (413), `FORMAT_PHOTO_INVALIDE` (415). Côté application, `src/components/BlocPhoto.tsx` (boutons « Prendre » et « Galerie ») et `src/utils/photo.ts` (redimensionnement à 1280 px avec l'API actuelle d'`expo-image-manipulator`, `manipulateAsync` étant dépréciée).
- **Rappel (partie 4)** : `POST /api/taches` accepte `date_echeance` (date ISO 8601 avec fuseau, enregistrée en UTC). Le rappel est programmé à la création, annulé quand la tâche est terminée ou supprimée, et reprogrammé si elle repasse « à faire ». La permission est demandée quand l'utilisateur choisit une échéance. Le canal Android « rappels » est créé au lancement (`src/app/_layout.tsx`), où `useOuvertureNotification` ouvre le détail de la tâche au toucher, que l'application soit ouverte, en arrière-plan ou fermée. Le détail affiche aussi l'échéance. **Limite connue d'Expo Go SDK 58 sur Android** ([expo/expo#53907](https://github.com/expo/expo/issues/53907), non corrigé) : toute création ou lecture de canal échoue (`NullPointerException` côté natif). L'application l'intercepte et programme alors les rappels sur le canal par défaut, d'importance normale : la notification arrive dans le volet, mais sans bannière. iOS n'a pas de canaux et n'est pas concerné ; un build de développement, qui n'utilise pas le code d'Expo Go, devrait l'éviter (non testé).
- **Secousse (partie 5)** : `useSecousse` (`src/hooks/useSecousse.ts`) prend un troisième paramètre, `actif` : l'accueil reste monté sous le détail et l'ajout, et l'accéléromètre n'est écouté que lorsqu'il est affiché. Sur Android 12 et plus, des mesures plus rapprochées que toutes les 200 ms demandent la permission `HIGH_SAMPLING_RATE_SENSORS`, déclarée dans `app.json` (prise en compte par un build de développement).
- **Temps réel (partie 6)** : `@fastify/websocket` (construit sur `ws`) écoute sur `/ws`, sur le même port que l'API (`src/temps-reel.ts`). Chaque création, modification (dont l'ajout d'une photo) ou suppression réussie diffuse `{ "type": "tache_creee" | "tache_modifiee" | "tache_supprimee", "tache": … }` à tous les clients. Dans l'application, `useTempsReel` (`src/hooks/useTempsReel.ts`) se reconnecte avec un délai croissant (1 s, 2 s, 4 s… 30 s au plus) et recharge la liste quand la connexion revient, les événements de la coupure étant perdus. Un événement de tâche terminée ou supprimée annule aussi le rappel programmé sur le téléphone. La route `/ws` n'apparaît pas dans la spec OpenAPI (qui ne décrit pas les WebSocket) ; le type des événements est donc déclaré des deux côtés.
