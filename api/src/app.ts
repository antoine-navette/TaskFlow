import { mkdirSync } from "node:fs";

import fastifyMultipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import fastifyWebsocket from "@fastify/websocket";
import Fastify, { type FastifyServerOptions } from "fastify";
import {
  fastifyZodOpenApiPlugin,
  fastifyZodOpenApiTransformers,
  serializerCompiler,
  validatorCompiler,
} from "fastify-zod-openapi";

import "./zod.js";
import { pool } from "./db.js";
import { DOSSIER_UPLOADS, PREFIXE_UPLOADS, TAILLE_MAX_PHOTO } from "./photos.js";
import { authRoutes } from "./routes/auth.js";
import { categoriesRoutes } from "./routes/categories.js";
import { tachesRoutes } from "./routes/taches.js";
import { tempsReelRoutes } from "./temps-reel.js";
import type { ErreurServeur, RequeteInvalide, RouteIntrouvable } from "./schemas/erreur.schema.js";

// Construit l'application (middlewares/plugins, routes, gestion des erreurs) sans la démarrer :
// server.ts la démarre, scripts/openapi.ts s'en sert pour générer la spec OpenAPI.
export function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options);

  // Validation des requêtes et des réponses par les schémas zod, qui génèrent aussi la spec OpenAPI
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.register(fastifyZodOpenApiPlugin);
  app.register(fastifySwagger, {
    openapi: {
      openapi: "3.1.0",
      info: { title: "TaskFlow API", version: "1.0.0" },
      // Toutes les routes exigent un token (sauf inscription et connexion, qui l'indiquent) :
      // le bouton « Authorize » de /docs l'ajoute aux requêtes de test
      components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } } },
      security: [{ bearerAuth: [] }],
    },
    ...fastifyZodOpenApiTransformers,
  });
  // Documentation interactive, pour tester les endpoints depuis le navigateur
  app.register(fastifySwaggerUi, { routePrefix: "/docs" });

  // Envoi de photos en multipart/form-data : un seul fichier, 5 Mo au plus
  app.register(fastifyMultipart, { limits: { fileSize: TAILLE_MAX_PHOTO, files: 1 } });
  // Les photos enregistrées sont servies telles quelles : GET /uploads/<fichier>
  mkdirSync(DOSSIER_UPLOADS, { recursive: true });
  app.register(fastifyStatic, { root: DOSSIER_UPLOADS, prefix: PREFIXE_UPLOADS });

  // WebSocket (paquet ws) branché sur le serveur HTTP de l'API : même port, chemin /ws
  // Les clients ne font qu'écouter : un message de plus d'1 Ko ferme la connexion (100 Mo acceptés par défaut)
  app.register(fastifyWebsocket, { options: { maxPayload: 1024 } });

  // Remplis par verifierToken sur les routes protégées (déclarés ici pour que Fastify les prévoie sur chaque requête)
  app.decorateRequest("utilisateurId", 0);
  app.decorateRequest("expirationToken", null);

  // Routes
  app.register(authRoutes, { prefix: "/api" });
  app.register(tachesRoutes, { prefix: "/api" });
  app.register(categoriesRoutes, { prefix: "/api" });
  app.register(tempsReelRoutes);

  app.setNotFoundHandler(async (request, reply) => {
    return reply.status(404).send({
      code: "ROUTE_INTROUVABLE",
      message: `Route ${request.method} ${request.url} introuvable`,
    } satisfies RouteIntrouvable);
  });

  app.setErrorHandler(async (err, request, reply) => {
    // Validation zod échouée (corps, paramètres) ou JSON mal formé
    if (err instanceof Error && "statusCode" in err && err.statusCode === 400) {
      request.log.warn({ err }, "Requête invalide");
      return reply.status(400).send({ code: "REQUETE_INVALIDE", message: err.message } satisfies RequeteInvalide);
    }

    request.log.error({ err }, "Erreur serveur");
    return reply
      .status(500)
      .send({ code: "ERREUR_SERVEUR", message: "Erreur interne du serveur" } satisfies ErreurServeur);
  });

  // Ferme les connexions MySQL à l'arrêt de l'application
  app.addHook("onClose", async () => {
    await pool.end();
  });

  return app;
}
