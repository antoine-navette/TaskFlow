# TP6 — Sécurité, finalisation et soutenance

L'énoncé du TP6 ne pose pas de questions. Ce fichier fait le lien entre la grille de l'énoncé et le projet, et donne le scénario de démonstration préparé pour la soutenance. Les écarts avec l'énoncé (Fastify, Expo Router, openapi-fetch) sont détaillés dans le [README racine](../README.md#sécurité-et-finalisation-tp6).

```bash
git switch -c tp6 tp5-fin
# API (dossier api/)
npm install bcrypt jsonwebtoken
npm install -D @types/bcrypt @types/jsonwebtoken
# application (dossier mobile/)
npx expo install expo-secure-store
```

## Livrables

| Livrable de l'énoncé                                                 | Où                                                                                                                 | Comment le vérifier                                                                                             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Inscription et connexion fonctionnelles, mots de passe hachés en base | `api/src/routes/auth.ts`, `api/src/auth.ts`                                                                        | `SELECT email, LEFT(mot_de_passe, 7) FROM utilisateurs;` → `$2b$10$` ; tests 1 à 5 de `api/resultats-tests.txt` |
| Toutes les routes de tâches protégées par le middleware             | `api/src/middlewares/auth.ts`, enregistré dans `api/src/routes/taches.ts` (et catégories, WebSocket)              | Tests 6 à 8 : sans token, token modifié, sans `Bearer` → 401                                                    |
| Chaque utilisateur ne voit que ses propres tâches                    | `api/src/repositories/taches.repository.ts` (`utilisateur_id = ?` dans chaque requête), `api/src/temps-reel.ts`    | Tests 18 à 21 : la tâche de l'autre utilisateur répond 404 ; Antoine et Camille connectés sur deux téléphones  |
| Token stocké avec SecureStore, envoyé automatiquement                | `mobile/src/services/session.ts`, middleware `http.use` de `mobile/src/services/api.ts`                            | Fermer et rouvrir l'application : la session est conservée, la liste se charge                                  |
| Déconnexion fonctionnelle                                            | `mobile/src/screens/ProfilScreen.tsx`, `mobile/src/hooks/useSession.tsx`                                           | Profil → « Se déconnecter » → écran de connexion ; « Retour » ne revient pas dans l'application                 |
| Confirmation avant suppression, ErrorBoundary en place               | `mobile/src/screens/AccueilScreen.tsx` (`confirmerSuppression`), `mobile/src/components/ErrorBoundary.tsx`         | « Supprimer » sur une tâche → alerte ; `throw new Error()` temporaire dans un écran → écran « Réessayer »       |
| README complet pour les deux projets                                 | [`api/README.md`](../api/README.md), [`mobile/README.md`](../mobile/README.md)                                     | Sections présentation, installation, architecture, fonctionnalités, limites                                     |

Au-delà de la grille :

- **Connexion** : un email inconnu et un mauvais mot de passe donnent la même réponse, dans le même temps (une empreinte factice est comparée quand l'email n'existe pas).
- **Inscription** : l'email est unique (409 sinon), et le nouveau compte est connecté directement.
- **Session expirée** : au bout de 2 heures, la première requête refusée ramène à la connexion, qui l'explique ; le WebSocket est fermé par le serveur à la même échéance. Une session expirée est aussi ignorée au lancement.
- **Navigation conditionnelle** : `Stack.Protected` d'Expo Router, avec l'écran de démarrage gardé le temps de relire la session.
- **Rappels** : la déconnexion annule les rappels programmés, pour qu'ils ne sonnent pas pour le compte suivant.

## Scénario de démonstration

Préparation, juste avant (depuis la racine du dépôt) :

```bash
docker compose up -d
docker compose exec -T mysql mysql -utaskflow -ptaskflow --default-character-set=utf8mb4 taskflow < database/demo.sql
cd api && npm run dev                  # premier terminal
cd mobile && npx expo start            # second terminal
```

Deux appareils avec Expo Go (un téléphone et un émulateur suffisent), sur le même réseau que l'ordinateur.

1. **Inscription** (appareil 1) : créer un compte. Montrer les erreurs (mots de passe différents, email déjà utilisé : `antoine@example.com`), puis le compte connecté directement, avec une liste vide.
2. **Déconnexion** : Profil → « Se déconnecter » → confirmation → écran de connexion.
3. **Connexion** : mauvais mot de passe (« Email ou mot de passe incorrect »), puis `antoine@example.com` / `antoine123` → les 9 tâches d'Antoine.
4. **Ajout complet** : titre, catégorie, échéance dans un peu plus d'une heure (« Rappel 1 h avant l'échéance »), lieu actuel. Ouvrir le détail : adresse et distance. Joindre une photo.
5. **Temps réel** (appareil 2) : se connecter avec le même compte, marquer une tâche terminée sur un appareil, elle change sur l'autre. Puis se connecter avec `camille@example.com` / `camille123` sur l'appareil 2 : ses 5 tâches seulement, et les changements d'Antoine n'y arrivent plus.
6. **Suppression** : « Supprimer » → confirmation → la tâche disparaît (et sur l'autre appareil d'Antoine).
7. **Secousse** : secouer le téléphone sur la liste → bandeau « Secousse détectée — liste rafraîchie ».
8. **Sécurité côté API** : `npm run test:curl` ou `api/resultats-tests.txt` (401 sans token ou avec un token modifié, 404 sur la tâche d'un autre utilisateur), et dans MySQL les mots de passe qui commencent par `$2b$10$`.
9. **Persistance** : fermer complètement l'application et la rouvrir : toujours connecté.

Le rappel (étape 4) arrive au bout de quelques minutes si l'échéance a été fixée à un peu plus d'une heure : à vérifier pendant la démonstration ou à montrer en fin de passage.
