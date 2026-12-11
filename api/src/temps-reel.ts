import type { FastifyInstance, FastifyPluginAsync } from "fastify";

import { verifierToken } from "./middlewares/auth.js";
import type { Tache } from "./schemas/tache.schema.js";

// Synchronisation en temps réel (TP5) : chaque création, modification ou suppression de tâche est diffusée
// aux applications connectées en WebSocket sur /ws, qui l'appliquent à leur liste.
// Les messages sont du JSON de la forme { "type": "tache_creee", "tache": { …la tâche… } } ; pour une suppression,
// c'est la tâche telle qu'elle était avant d'être supprimée.
// Depuis le TP6, la connexion exige un token, et chaque événement n'est envoyé qu'aux connexions de l'utilisateur
// à qui appartient la tâche (le même utilisateur peut être connecté depuis plusieurs appareils).
export type EvenementTache = {
  type: "tache_creee" | "tache_modifiee" | "tache_supprimee";
  tache: Tache;
};

// Code de fermeture propre à l'application (4000-4999) : le token a expiré, l'app doit renvoyer vers la connexion
export const CODE_TOKEN_EXPIRE = 4001;

// Utilisateur de chaque connexion ouverte. WeakMap : une connexion fermée et oubliée par le serveur
// disparaît d'elle-même, sans qu'il faille la retirer.
const utilisateurDe = new WeakMap<object, number>();

// Envoie l'événement aux connexions de cet utilisateur (le serveur WebSocket est fourni par @fastify/websocket, voir app.ts)
export function diffuser(app: FastifyInstance, utilisateurId: number, evenement: EvenementTache) {
  const message = JSON.stringify(evenement);
  for (const client of app.websocketServer.clients) {
    // Un client en cours de connexion ou de fermeture ne peut pas recevoir de message
    if (utilisateurDe.get(client) === utilisateurId && client.readyState === client.OPEN) client.send(message);
  }
}

// Point de connexion : les clients ne font qu'écouter, le serveur ignore ce qu'ils envoient
export const tempsReelRoutes: FastifyPluginAsync = async (app) => {
  // Vérifié sur la requête HTTP d'ouverture : sans token valide, elle reçoit un 401 et la connexion n'est pas établie
  app.addHook("onRequest", verifierToken);

  app.get("/ws", { websocket: true, schema: { hide: true } }, (socket, request) => {
    const { utilisateurId, expirationToken } = request;
    utilisateurDe.set(socket, utilisateurId);
    request.log.info({ utilisateurId }, "Client temps réel connecté");

    // La connexion ne survit pas à son token : à son expiration, le serveur la ferme
    const delai = (expirationToken?.getTime() ?? 0) - Date.now();
    const minuteur = setTimeout(() => socket.close(CODE_TOKEN_EXPIRE, "Token expiré"), Math.max(delai, 0));

    socket.on("close", () => {
      clearTimeout(minuteur);
      request.log.info({ utilisateurId }, "Client temps réel déconnecté");
    });
  });
};
