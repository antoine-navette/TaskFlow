# taskflow-api

API REST de TaskFlow, l'application mobile de gestion de tâches du projet fil rouge (MBA2 DEV · Application Mobile & Connectée). Elle stocke les tâches dans MySQL et les sert à l'application Expo du dossier [`mobile/`](../mobile/README.md).

- **Comptes** : inscription et connexion, mots de passe hachés avec bcrypt, sessions par token JWT valable 2 heures.
- **Tâches** : CRUD complet. Chaque utilisateur ne voit et ne modifie que ses propres tâches.
- **Fonctionnalités connectées** : lieu et échéance d'une tâche, envoi de photo, synchronisation en temps réel par WebSocket.
- **Documentation interactive** : Swagger UI sur `/docs`, générée à partir des schémas de validation.

Construite avec Fastify 5, TypeScript, zod et mysql2. Le professeur a autorisé Fastify à la place d'Express (les correspondances sont détaillées dans le [README racine](../README.md#api-tp4)).

## Installation

Prérequis :

- Node.js **≥ 22.13**
- La base MySQL lancée avec Docker, depuis la racine du dépôt : `docker compose up -d` (voir le [README racine](../README.md#lancer-la-base-de-données))

```bash
cd api
npm install
# Secret qui signe les tokens : à générer une fois, dans .env (jamais versionné)
echo "JWT_SECRET=\"$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")\"" >> .env
npm run dev
```

L'API écoute sur le port 3000 de toutes les interfaces : le téléphone la joint par l'adresse IP de l'ordinateur sur le réseau local. Swagger UI est sur http://localhost:3000/docs (bouton « Authorize » pour y coller un token).

### Configuration

Les variables sont lues dans `.env.example` (valeurs par défaut pour le développement, versionné), puis dans `.env` (non versionné), qui l'emporte. Elles sont validées au démarrage : une valeur absente ou invalide arrête l'API avec un message explicite.

| Variable       | Défaut (`.env.example`)                               | Rôle                                                |
| -------------- | ----------------------------------------------------- | --------------------------------------------------- |
| `DATABASE_URL` | `mysql://taskflow:taskflow@127.0.0.1:3306/taskflow?…` | Base MySQL du `compose.yaml`                        |
| `HOST`         | `0.0.0.0`                                             | Interfaces d'écoute (toutes, pour le téléphone)     |
| `PORT`         | `3000`                                                | Port HTTP et WebSocket                              |
| `JWT_SECRET`   | aucun, **obligatoire** dans `.env`                    | Clé de signature des tokens, 32 caractères au moins |

`JWT_SECRET` n'a volontairement pas de valeur par défaut : `.env.example` est chargé tel quel et versionné, donc un secret écrit dedans serait public, et permettrait à n'importe qui de fabriquer un token valide pour n'importe quel utilisateur.

### Commandes

| Commande               | Rôle                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run dev`          | Démarre l'API et la redémarre à chaque modification                                               |
| `npm start`            | Démarre l'API sans surveillance des fichiers                                                      |
| `npm run test:curl`    | Teste l'API avec curl (API démarrée, base fraîche) et écrit `resultats-tests.txt`                 |
| `npm run openapi`      | Régénère `openapi.json` à partir des schémas des routes (puis `npm run api:types` dans `mobile/`) |
| `npm run lint`         | ESLint                                                                                            |
| `npm run typecheck`    | Vérification des types                                                                            |
| `npm run format:check` | Vérification du formatage (Prettier)                                                              |

## Architecture

```
api/
├── src/
│   ├── server.ts            ← démarrage (écoute sur HOST:PORT)
│   ├── app.ts               ← construction de l'application : plugins, routes, gestion des erreurs
│   ├── env.ts               ← lecture et validation des variables d'environnement
│   ├── db.ts                ← pool de connexions MySQL
│   ├── auth.ts              ← bcrypt (hachage, vérification) et JWT (signature, lecture)
│   ├── middlewares/auth.ts  ← verifierToken : protège les routes
│   ├── routes/              ← endpoints : validation, codes HTTP (rôle de contrôleur)
│   ├── repositories/        ← tout le SQL, en requêtes préparées (rôle de modèle)
│   ├── schemas/             ← schémas zod : validation des requêtes et réponses, spec OpenAPI
│   ├── photos.ts            ← enregistrement et suppression des photos (dossier uploads/)
│   └── temps-reel.ts        ← WebSocket /ws et diffusion des événements
├── scripts/
│   ├── openapi.ts           ← génère openapi.json (lu par l'application mobile)
│   └── tester-api.sh        ← tests curl (npm run test:curl)
├── openapi.json             ← spec OpenAPI générée, versionnée
├── resultats-tests.txt      ← dernière exécution des tests curl
└── uploads/                 ← photos envoyées (non versionné)
```

Parcours d'une requête protégée, par exemple `PUT /api/taches/12` :

1. **`verifierToken`** (hook `onRequest`) lit l'en-tête `Authorization: Bearer <token>`, vérifie sa signature et son expiration, et range l'id de l'utilisateur dans `request.utilisateurId`. Sinon : 401, et la route n'est pas exécutée (le corps n'est même pas lu).
2. **Validation** : Fastify vérifie les paramètres et le corps avec les schémas zod de la route. Sinon : 400 `REQUETE_INVALIDE`.
3. **Route** (`routes/taches.ts`) : appelle le repository avec l'utilisateur connecté.
4. **Repository** (`repositories/taches.repository.ts`) : exécute le SQL, toujours filtré par `utilisateur_id = ?`, et renvoie `[résultat, null]` ou `[null, code d'erreur]` pour les cas prévus (tâche introuvable…).
5. **Réponse** : la route traduit le code en statut HTTP, diffuse l'événement en temps réel, puis la réponse est sérialisée selon son schéma (aucun champ non déclaré ne peut fuiter).

Les erreurs imprévues (base injoignable…) sont journalisées et renvoyées en 500 `ERREUR_SERVEUR`, sans détail technique.

## Fonctionnalités

### Endpoints

| Méthode et chemin            | Accès    | Rôle                                                            | Erreurs                           |
| ---------------------------- | -------- | --------------------------------------------------------------- | --------------------------------- |
| `POST /api/inscription`      | public   | Crée un compte, renvoie `{ token, utilisateur }` (201)          | 400, 409 `EMAIL_DEJA_UTILISE`     |
| `POST /api/connexion`        | public   | Renvoie `{ token, utilisateur }` (200)                          | 400, 401 `IDENTIFIANTS_INVALIDES` |
| `GET /api/taches`            | connecté | Tâches de l'utilisateur, avec le nom de leur catégorie          | 401                               |
| `GET /api/taches/:id`        | connecté | Détail d'une tâche                                              | 401, 404                          |
| `POST /api/taches`           | connecté | Crée une tâche (titre, description, catégorie, lieu, échéance)  | 400, 401                          |
| `PUT /api/taches/:id`        | connecté | Modifie les champs envoyés (par exemple `{ "terminee": true }`) | 400, 401, 404                     |
| `DELETE /api/taches/:id`     | connecté | Supprime la tâche et sa photo (204)                             | 401, 404                          |
| `POST /api/taches/:id/photo` | connecté | Joint une photo (`multipart/form-data`, champ `photo`)          | 400, 401, 404, 413, 415           |
| `GET /api/categories`        | connecté | Catégories proposées dans le formulaire d'ajout                 | 401                               |
| `GET /ws`                    | connecté | WebSocket de synchronisation en temps réel                      | 401 à l'ouverture                 |
| `GET /uploads/<fichier>`     | public   | Photos enregistrées                                             | 404                               |

Toutes les erreurs ont la forme `{ "code": "...", "message": "..." }`. La liste exacte des codes de chaque route est dans la spec OpenAPI (`/docs`), d'où l'application mobile tire ses types.

### Authentification

- **Inscription** : nom, email (ramené en minuscules) et mot de passe de 8 caractères au moins. Le mot de passe est haché avec bcrypt (coût 10) avant d'être enregistré : seule l'empreinte, qui commence par `$2b$10$`, est en base. L'unicité de l'email est garantie par une contrainte `UNIQUE` de MySQL (409 en cas de doublon). Le compte est connecté directement (token dans la réponse).
- **Connexion** : `bcrypt.compare` compare le mot de passe saisi à l'empreinte enregistrée. Un email inconnu et un mauvais mot de passe donnent la même réponse (401 « Email ou mot de passe incorrect »), dans le même temps : une empreinte factice est comparée quand l'email n'existe pas, pour que la durée de la réponse ne révèle pas quels emails sont inscrits.
- **Token** : JWT signé en HS256 avec `JWT_SECRET`, valable 2 heures, qui ne contient que l'id de l'utilisateur (`sub`). Il est lisible par tous, mais toute modification invalide la signature.
- **Routes protégées** : toutes sauf l'inscription, la connexion, les photos et `/docs`. Un token absent, modifié, signé avec une autre clé ou expiré donne la même 401 `NON_AUTHENTIFIE`.
- **Isolement** : chaque requête SQL sur les tâches (lecture, modification, photo, suppression) est filtrée par `utilisateur_id = ?`. La tâche d'un autre utilisateur répond 404, comme si elle n'existait pas.

### Photos

`POST /api/taches/:id/photo` accepte une image JPEG, PNG ou WebP de 5 Mo au plus, et renvoie la tâche mise à jour. Le fichier est écrit au fil de l'eau dans `uploads/`, sous un nom aléatoire (`tache-<id>-<uuid>.jpg`), puis servi sous `/uploads/`. Une photo remplacée, ou celle d'une tâche supprimée, est effacée du disque.

### Temps réel

Le WebSocket `/ws` partage le port de l'API. L'ouverture exige le token (en-tête `Authorization`) ; chaque création, modification ou suppression de tâche est ensuite envoyée aux connexions de son propriétaire uniquement (il peut être connecté depuis plusieurs appareils), sous la forme :

```json
{ "type": "tache_creee" | "tache_modifiee" | "tache_supprimee", "tache": { "id": 12, "titre": "…" } }
```

La connexion est fermée par le serveur (code `4001`) à l'expiration du token : elle ne lui survit pas.

## Tests

`npm run test:curl` (API démarrée, sur une base fraîche) exécute 21 requêtes et écrit pour chacune la commande, le code HTTP et la réponse dans `resultats-tests.txt` :

- **Authentification** : mauvais mot de passe et email inconnu (401), email déjà utilisé (409), connexion d'Antoine et de Camille (200 + token).
- **Protection** : sans token, avec un token dont l'utilisateur a été modifié, sans le préfixe `Bearer` : 401 dans les trois cas.
- **CRUD des tâches** (TP4) : lecture, création, validation (400), modification, suppression, 404.
- **Isolement** : Antoine ne voit pas la tâche de Camille, et Camille ne peut ni modifier ni supprimer celle d'Antoine (404).

Comptes de test (`database/data.sql`) : `antoine@example.com` / `antoine123` et `camille@example.com` / `camille123`.

## Limites

- **Pas de chiffrement en transit** : l'API parle HTTP et `ws://` sur le réseau local, donc le token et les mots de passe circulent en clair sur le Wi-Fi. En production, l'API serait placée derrière un proxy HTTPS (`https://`, `wss://`).
- **Pas de révocation des tokens** : la déconnexion efface le token du téléphone, mais un token copié reste valable jusqu'à son expiration (2 heures au plus). Il n'y a pas non plus de token de renouvellement : il faut se reconnecter toutes les 2 heures.
- **Pas de limitation des tentatives de connexion** : bcrypt ralentit chaque essai, mais rien n'empêche d'enchaîner les essais sur un compte. Une limite par adresse IP (par exemple `@fastify/rate-limit`) serait à ajouter.
- **Photos publiques** : `/uploads/` est servi sans token. Les noms de fichiers contiennent un UUID aléatoire, impossible à deviner, mais quiconque obtient l'URL d'une photo peut l'afficher.
- **Comptes** : pas de modification du mot de passe, de réinitialisation par email, ni de suppression de compte.
- **CORS** : aucun site web n'est autorisé à lire les réponses de l'API ; seule l'application native peut l'utiliser (la version web d'Expo ne fonctionne pas).
