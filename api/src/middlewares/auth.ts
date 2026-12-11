import type { FastifyReply, FastifyRequest } from "fastify";

import { lireToken } from "../auth.js";
import type { NonAuthentifie } from "../schemas/erreur.schema.js";

declare module "fastify" {
  interface FastifyRequest {
    // Utilisateur connecté et fin de validité de son token, tirés du token par verifierToken :
    // 0 et null sur une route non protégée
    utilisateurId: number;
    expirationToken: Date | null;
  }
}

const NON_AUTHENTIFIE = { code: "NON_AUTHENTIFIE", message: "Connexion requise" } as const satisfies NonAuthentifie;

// Hook onRequest des routes protégées : la requête n'atteint la route que si elle porte un token valide,
// dans l'en-tête « Authorization: Bearer <token> ». Le corps n'est même pas lu sinon.
export async function verifierToken(request: FastifyRequest, reply: FastifyReply) {
  const [type, token] = (request.headers.authorization ?? "").split(" ");
  const session = type === "Bearer" && token ? lireToken(token) : null;
  // Même réponse pour un token absent, modifié ou expiré : l'app renvoie dans tous les cas vers la connexion
  if (!session) return reply.status(401).send(NON_AUTHENTIFIE);

  request.utilisateurId = session.utilisateurId;
  request.expirationToken = session.expiration;
}
