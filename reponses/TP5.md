# TP5 — Réponses aux questions

## 1. Préparer le projet

Commandes complétées (avec Fastify au lieu d'Express, voir le README) :

```bash
git switch -c tp5 tp4-fin
# application (dossier mobile/)
npx expo install expo-location expo-image-picker expo-image-manipulator expo-sensors expo-notifications
# API (dossier api/) : réception de fichiers + WebSocket, + fichiers statiques pour /uploads
npm install @fastify/multipart @fastify/websocket @fastify/static
```

Avec Express, comme dans l'énoncé, ce serait `npm install multer ws`. `@fastify/multipart` joue le rôle de multer, et `@fastify/websocket` s'appuie sur le paquet `ws`.

### Q1.1 — Pourquoi utiliser `npx expo install` plutôt que `npm install` pour les modules `expo-*` ?

Les modules `expo-*` contiennent du code natif (Android et iOS), qui doit correspondre exactement à la version du SDK Expo du projet, et donc à ce qu'embarque Expo Go. `npm install` installe la dernière version publiée, qui peut viser un SDK plus récent : l'application planterait ou le module serait introuvable au lancement. `npx expo install` choisit à la place la version testée et compatible avec le SDK installé (ici SDK 58), puis appelle le gestionnaire de paquets du projet (npm, yarn, pnpm ou bun). C'est aussi ce qui permet de corriger les versions incompatibles avec `npx expo install --fix`.

## 2. Associer un lieu à une tâche

Fichiers : `mobile/src/services/permissions.ts` (`demanderPermissionPosition`), `mobile/src/screens/AjouterScreen.tsx` (bouton « 📍 Lieu actuel », state `lieu`), `mobile/src/components/BlocLieu.tsx` (adresse et distance dans le détail), `mobile/src/utils/lieu.ts` (Haversine, mise en forme de l'adresse). Côté API, `POST /api/taches` accepte `latitude`, `longitude` et `adresse`, et la tâche les renvoie.

Trous de l'extrait complétés :

```ts
const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
const [a] = await Location.reverseGeocodeAsync({ latitude, longitude });
setLieu({ latitude, longitude, adresse: a ? formaterAdresse(a) : "" });
```

### Q2.1 — Que se passe-t-il si l'utilisateur refuse la permission ? Comment votre écran le gère-t-il ?

`requestForegroundPermissionsAsync` ne lève pas d'erreur : elle renvoie `granted: false`. `demanderPermissionPosition` renvoie alors `false` et `utiliserPositionActuelle` s'arrête avant de lire la position (lire la position sans autorisation lèverait une erreur). L'écran ne plante pas et passe en mode dégradé : le lieu est facultatif, donc la tâche peut toujours être créée, simplement sans lieu. Une alerte explique pourquoi aucun lieu n'est ajouté. Si `canAskAgain` vaut `false` (refus définitif, le système n'affichera plus la demande), l'alerte propose d'ouvrir les réglages de l'application (`Linking.openSettings()`). L'utilisateur peut aussi réessayer plus tard avec le même bouton.

La permission est demandée au moment où elle sert (appui sur le bouton), pas au lancement de l'application : l'utilisateur comprend pourquoi on la lui demande. Dans le détail, la distance n'est calculée automatiquement que si la permission a déjà été accordée (`getForegroundPermissionsAsync`, qui ne déclenche pas de demande) ; sinon c'est le bouton « Utiliser ma position actuelle » qui la demande. Les autres échecs (localisation désactivée sur le téléphone, géocodage impossible sans réseau) sont aussi gérés : alerte dans le premier cas, lieu gardé avec ses seules coordonnées dans le second.

### Q2.2 — Pourquoi stocker à la fois les coordonnées et l'adresse ?

Elles n'ont pas le même usage. Les coordonnées sont précises et calculables : elles servent à mesurer la distance (Haversine), à placer la tâche sur une carte ou à déclencher une action à proximité. Mais « 49.0712, 2.3361 » ne parle pas à l'utilisateur, qui a besoin de l'adresse lisible.

On pourrait recalculer l'adresse à partir des coordonnées à chaque affichage, mais le géocodage inverse demande du réseau, prend du temps, est limité en nombre d'appels (la doc Expo déconseille les requêtes trop fréquentes) et son résultat peut changer avec le temps ou d'un appareil à l'autre. Le stocker une fois, au moment de la création, rend l'affichage immédiat, hors ligne, et identique pour tous. À l'inverse, retrouver des coordonnées précises à partir de l'adresse (géocodage) serait approximatif. Garder les deux évite donc toute conversion ultérieure.

## 3. Joindre une photo

Fichiers : `mobile/src/components/BlocPhoto.tsx` (boutons « 📷 Prendre » et « 🖼 Galerie », `quality: 0.7`), `mobile/src/utils/photo.ts` (redimensionnement à 1280 px de large avec `expo-image-manipulator`), `envoyerPhoto` dans `mobile/src/services/api.ts`. Côté API, `POST /api/taches/:id/photo` dans `api/src/routes/taches.ts` et l'enregistrement des fichiers dans `api/src/photos.ts` (`@fastify/multipart` à la place de multer : limite de 5 Mo, JPEG, PNG ou WebP uniquement, `photo_url` en base, dossier `/uploads` servi par `@fastify/static`).

Trous de l'extrait complétés : le champ s'appelle `photo` et le type est `multipart/form-data`.

```ts
donnees.append('photo', { uri: photo.uri, name: 'photo.jpg', type: 'image/jpeg' });
const { data } = await api.post(`/taches/${tacheId}/photo`, donnees, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
```

Dans le projet, l'en-tête n'est pas écrit à la main : `fetch` le génère lui-même à partir du `FormData` (`multipart/form-data; boundary=…`), avec la frontière qui sépare les parties et sans laquelle le serveur ne peut pas lire le corps. Et avec le SDK 58, le `fetch` global est celui d'Expo, qui n'accepte pas l'objet `{ uri, name, type }` propre à React Native : la photo est jointe sous forme de `File` (`expo-file-system`), qui fournit lui aussi le nom et le type du fichier.

### Q3.1 — Pourquoi la photo n'est-elle pas envoyée dans le corps JSON de la requête ?

JSON est un format texte : il ne sait pas représenter des octets bruts. Pour y mettre une photo, il faudrait l'encoder en texte (base64), ce qui augmente sa taille d'environ 33 % (4 octets de texte pour 3 octets d'image), et oblige l'application à charger toute l'image en mémoire pour l'encoder, puis le serveur à tout recevoir, tout décoder et garder la chaîne entière en mémoire avant de pouvoir l'enregistrer.

`multipart/form-data` est le format prévu pour envoyer des fichiers : le corps est découpé en parties séparées par une frontière, chacune avec ses propres en-têtes (nom du champ, nom du fichier, type `image/jpeg`), et les octets de l'image y sont transmis tels quels. Le serveur peut ainsi lire le fichier au fil de l'eau et l'écrire directement sur le disque, connaître son type avant de l'accepter, et couper l'envoi dès que la limite de 5 Mo est dépassée. On peut aussi envoyer, dans la même requête, d'autres champs texte à côté du fichier.

## 4. Rappel d'échéance par notification locale

Fichiers : `mobile/src/services/notifications.ts` (handler, canal Android « rappels », permission, `planifierRappel`, `annulerRappel`), `mobile/src/hooks/useOuvertureNotification.ts` (appelé dans `mobile/src/app/_layout.tsx`), `mobile/src/components/ChampEcheance.tsx` (champ « échéance » de `AjouterScreen`). Côté API, `POST /api/taches` accepte `date_echeance`.

Trous de l'extrait complétés : 1 heure en millisecondes, et l'identifiant de la tâche dans `data`.

```ts
const rappel = new Date(new Date(tache.date_echeance).getTime() - 60 * 60 * 1000);
// …
content: { title: `⏰ Rappel : ${tache.titre}`, body: 'Échéance dans 1 heure', data: { tacheId: tache.id } },
```

Le rappel est programmé juste après la création de la tâche. Son identifiant est conservé dans AsyncStorage (clé `rappel:<id>`). Il est annulé quand la tâche est marquée terminée ou supprimée, et reprogrammé si elle repasse « à faire » avant l'heure du rappel. La permission est demandée au moment où l'utilisateur choisit une échéance ; s'il refuse, la tâche garde son échéance, sans rappel.

### Q4.1 — Comment tester le rappel sans attendre une heure ?

Le plus simple est de choisir une échéance à peine plus d'une heure plus tard : avec une échéance à 11 h 02 alors qu'il est 10 h 00, le rappel (1 h avant) arrive à 10 h 02. On peut ensuite vérifier les trois cas : application ouverte (bannière affichée grâce au handler), en arrière-plan et complètement fermée (toucher la notification doit ouvrir le détail de la tâche).

Pour un test immédiat, on peut aussi remplacer temporairement le déclencheur DATE par un déclencheur relatif : `{ type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 10, channelId: 'rappels' }` ; ou retirer temporairement moins d'une heure (par exemple 1 minute) à l'échéance. `Notifications.getAllScheduledNotificationsAsync()` liste les notifications programmées, ce qui permet de vérifier l'heure prévue du rappel, puis qu'il disparaît bien quand la tâche est terminée ou supprimée.

Il faut tester sur un vrai téléphone : les notifications ne fonctionnent pas sur le web, et les notifications locales restent disponibles dans Expo Go (seules les notifications push demandent un build de développement).

### Q4.2 — Pourquoi faut-il conserver l'identifiant de la notification ?

Une notification programmée vit dans le système du téléphone, indépendamment de l'application : si on ne fait rien, elle se déclenchera à l'heure prévue, même si la tâche a été terminée ou supprimée entre-temps, ce qui serait un rappel inutile, voire trompeur (et son toucher ouvrirait une tâche qui n'existe plus). Pour l'annuler, `cancelScheduledNotificationAsync` demande l'identifiant renvoyé par `scheduleNotificationAsync` : c'est le seul moyen de désigner cette notification-là.

L'identifiant est stocké dans AsyncStorage, et non dans un simple state, parce que la tâche peut être terminée des jours plus tard, après que l'application a été fermée : un state serait perdu. Il est associé à l'identifiant de la tâche (clé `rappel:<id>`), ce qui permet de retrouver le rappel à annuler à partir de la tâche, et d'éviter d'en programmer deux pour la même tâche.

## 5. Secouer pour rafraîchir

Fichiers : `mobile/src/hooks/useSecousse.ts`, branché dans `mobile/src/screens/AccueilScreen.tsx` (bandeau « ↻ Secousse détectée — liste rafraîchie » pendant 2 secondes).

Trous de l'extrait complétés :

```ts
const norme = Math.sqrt(x * x + y * y + z * z);
if (norme > seuil && Date.now() - derniere.current > 1000) {
// …
return () => abonnement.remove();
```

Au repos, l'accéléromètre mesure la pesanteur : une norme d'environ 1 g, quelle que soit l'orientation du téléphone. C'est pour cela qu'on compare la norme, et non un seul axe, à un seuil de 1,8 g, qu'on n'atteint qu'en secouant franchement. Une secousse dure plusieurs mesures (une toutes les 50 ms) : l'anti-rebond d'une seconde évite de recharger la liste dix fois. `derniere` est un `useRef` et non un state : la valeur doit survivre aux rendus, mais la modifier ne doit pas en provoquer un.

Le hook reçoit un troisième paramètre, `actif` : l'accueil reste monté sous le détail et l'ajout, et l'écoute n'est active que lorsqu'il est affiché (`useIsFocused`).

### Q5.1 — Pourquoi `rafraichir` est-elle enveloppée dans `useCallback` ?

Dans le projet, la fonction passée à `useSecousse` s'appelle `rafraichirParSecousse` : le nom `rafraichir` était déjà pris par le « tirer pour rafraîchir » de la liste (TP4).

Une fonction déclarée dans un composant est recréée à chaque rendu : c'est une nouvelle valeur à chaque fois, même si son code est identique. Or `onSecousse` est une dépendance du `useEffect` de `useSecousse`. Sans `useCallback`, chaque rendu de l'accueil (et rafraîchir la liste en provoque justement) relancerait l'effet : désabonnement de l'accéléromètre, puis nouvel abonnement et nouveau `setUpdateInterval`. C'est du travail inutile, et des mesures peuvent être perdues pendant la bascule.

`useCallback(fn, [])` renvoie la même fonction tant que ses dépendances ne changent pas : l'effet ne s'exécute qu'une fois, et l'abonnement reste en place tant que l'écran est affiché. Ici la fonction n'utilise que `chargerTaches` (définie hors du composant) et les fonctions `setEtat` / `setBandeau`, qui sont stables : la liste de dépendances est donc vide.

À noter : le projet active le React Compiler (`reactCompiler` dans `app.json`), qui mémorise automatiquement ce genre de fonction. Le `useCallback` explicite reste correct et rend l'intention visible, sans dépendre du compilateur.

## 6. Synchronisation en temps réel

Fichiers : `api/src/temps-reel.ts` (route `/ws` et `diffuser()`), `api/src/app.ts` (`@fastify/websocket`, construit sur le paquet `ws`, branché sur le serveur HTTP de l'API), appels à `diffuser()` dans `api/src/routes/taches.ts` (POST, PUT, DELETE et route photo). Côté application, `mobile/src/hooks/useTempsReel.ts` et son branchement dans `mobile/src/screens/AccueilScreen.tsx`.

Trous de l'extrait complétés (version Express + ws de l'énoncé) :

```js
const wss = new WebSocketServer({ server: serveur });
// …
wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(message); });
```

Avec Fastify, `@fastify/websocket` crée ce `WebSocketServer` sur le serveur HTTP de Fastify (même port 3000) et l'expose dans `app.websocketServer` ; `diffuser()` fait exactement la même boucle. Chaque événement a la forme `{ "type": "tache_creee" | "tache_modifiee" | "tache_supprimee", "tache": { … } }`. L'ajout d'une photo est diffusé comme une `tache_modifiee` (la tâche a changé de `photo_url`). Une requête en erreur (404, 400…) ne diffuse rien.

Le hook se reconnecte après 1 s, 2 s, 4 s, 8 s… jusqu'à 30 s entre deux tentatives, et revient à 1 s dès qu'une connexion aboutit. À la reconnexion, la liste est rechargée : les événements diffusés pendant la coupure ont été perdus. Un événement reçu pour une tâche terminée ou supprimée annule aussi le rappel programmé sur ce téléphone.

### Q6.1 — Pourquoi tester `prev.some(t => t.id === ev.tache.id)` lors d'une création ?

Pour ne pas afficher deux fois la même tâche. Une même création peut en effet arriver par deux chemins. Le cas le plus courant : la tâche est créée sur ce téléphone. L'API la diffuse à tous les clients, y compris celui qui l'a créée : l'événement `tache_creee` l'ajoute à la liste ; puis, au retour sur l'accueil, la liste est rechargée depuis l'API et contient déjà la tâche. Selon l'ordre d'arrivée (l'événement peut aussi arriver après le rechargement, ou après une resynchronisation à la reconnexion), la tâche serait ajoutée une seconde fois.

Avec un doublon, la liste affiche deux cartes identiques, la `FlatList` reçoit deux éléments avec la même clé (`keyExtractor` renvoie l'id), ce que React signale et qui peut mélanger le rendu des cartes, et supprimer l'une des deux laisserait l'autre affichée. Tester l'id avant d'ajouter rend l'application de l'événement idempotente : l'appliquer deux fois donne le même résultat que l'appliquer une fois. C'est déjà le cas naturellement pour `tache_modifiee` (remplacement par id) et `tache_supprimee` (filtre par id) ; seule la création, qui ajoute un élément, a besoin de ce test.

### Q6.2 — Ce WebSocket est-il sûr en production ? Que faudra-t-il changer au Module 6 ?

Non. En l'état :

- **Aucune authentification** : n'importe qui sur le réseau qui connaît l'adresse peut se connecter à `/ws`, sans compte.
- **Aucun filtrage** : chaque événement est envoyé à tous les clients, avec la tâche complète (titre, description, adresse et coordonnées GPS, photo). Un utilisateur reçoit donc les tâches de tous les autres, y compris leur position.
- **Pas de chiffrement** : `ws://` circule en clair, comme `http://`. Sur un Wi-Fi public, n'importe qui peut lire les messages, voire les modifier.
- **Pas de vérification de l'origine** : une page web malveillante ouverte dans un navigateur du même réseau pourrait se connecter et lire le flux (les WebSocket ne sont pas soumis à la politique CORS).
- La route photo et le dossier `/uploads` sont eux aussi ouverts à tous, comme le reste de l'API à ce stade.

Seul garde-fou ajouté : les messages envoyés par un client sont limités à 1 Ko (100 Mo acceptés par défaut), puisque les clients ne font qu'écouter.

Au Module 6, il faudra :

- **Authentifier la connexion par un JWT** : le client envoie son jeton à l'ouverture (en-tête, paramètre ou premier message), le serveur le vérifie avant d'accepter la connexion et refuse sinon ; la connexion est alors associée à l'utilisateur.
- **Filtrer la diffusion par utilisateur** : `diffuser()` n'envoie un événement qu'aux connexions de l'utilisateur propriétaire de la tâche (`utilisateur_id`), au lieu de tous les clients. Les routes REST (dont la photo) doivent de même vérifier le jeton et que la tâche appartient à l'utilisateur.
- **Chiffrer avec `wss://`** (et `https://` pour l'API) : TLS, en général derrière un reverse proxy.
- En complément : vérifier l'en-tête `Origin`, limiter le nombre de connexions, et envoyer régulièrement un ping pour fermer les connexions mortes. Pour un jeton qui expire pendant une connexion ouverte, il faudra aussi prévoir de fermer la connexion (le client se reconnectera avec un nouveau jeton).
