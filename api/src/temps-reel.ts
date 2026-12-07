import type { FastifyInstance, FastifyPluginAsync } from "fastify";

import type { Tache } from "./schemas/tache.schema.js";

// Synchronisation en temps réel (TP5) : chaque création, modification ou suppression de tâche est diffusée
// à toutes les applications connectées en WebSocket sur /ws, qui l'appliquent à leur liste.
// Les messages sont du JSON de la forme { "type": "tache_creee", "tache": { …la tâche… } } ; pour une suppression,
// c'est la tâche telle qu'elle était avant d'être supprimée.
export type EvenementTache = {
  type: "tache_creee" | "tache_modifiee" | "tache_supprimee";
  tache: Tache;
};

// Envoie l'événement à tous les clients connectés (le serveur WebSocket est fourni par @fastify/websocket, voir app.ts)
export function diffuser(app: FastifyInstance, evenement: EvenementTache) {
  const message = JSON.stringify(evenement);
  for (const client of app.websocketServer.clients) {
    // Un client en cours de connexion ou de fermeture ne peut pas recevoir de message
    if (client.readyState === client.OPEN) client.send(message);
  }
}

// Point de connexion : les clients ne font qu'écouter, le serveur ignore ce qu'ils envoient
export const tempsReelRoutes: FastifyPluginAsync = async (app) => {
  app.get("/ws", { websocket: true, schema: { hide: true } }, (socket, request) => {
    request.log.info("Client temps réel connecté");
    socket.on("close", () => request.log.info("Client temps réel déconnecté"));
  });
};
