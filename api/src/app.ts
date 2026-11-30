import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import Fastify, { type FastifyServerOptions } from "fastify";
import {
  fastifyZodOpenApiPlugin,
  fastifyZodOpenApiTransformers,
  serializerCompiler,
  validatorCompiler,
} from "fastify-zod-openapi";

import "./zod.js";
import { pool } from "./db.js";
import { categoriesRoutes } from "./routes/categories.js";
import { tachesRoutes } from "./routes/taches.js";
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
    },
    ...fastifyZodOpenApiTransformers,
  });
  // Documentation interactive, pour tester les endpoints depuis le navigateur
  app.register(fastifySwaggerUi, { routePrefix: "/docs" });

  // Routes
  app.register(tachesRoutes, { prefix: "/api" });
  app.register(categoriesRoutes, { prefix: "/api" });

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
