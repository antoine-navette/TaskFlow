import type { FastifyPluginAsync } from "fastify";
import type { FastifyZodOpenApiSchema, FastifyZodOpenApiTypeProvider } from "fastify-zod-openapi";
import { z } from "zod";

import {
  creerTache,
  listerTaches,
  modifierTache,
  supprimerTache,
  trouverTache,
} from "../repositories/taches.repository.js";
import {
  categorieIntrouvableSchema,
  erreurServeurSchema,
  requeteInvalideSchema,
  tacheIntrouvableSchema,
} from "../schemas/erreur.schema.js";
import { creerTacheSchema, idParamsSchema, modifierTacheSchema, tacheSchema } from "../schemas/tache.schema.js";

// En attendant l'authentification (TP6), toutes les tâches créées appartiennent au premier utilisateur
const UTILISATEUR_ID_PAR_DEFAUT = 1;

const TACHE_INTROUVABLE = { code: "TACHE_INTROUVABLE", message: "Tâche introuvable" } as const;
const CATEGORIE_INTROUVABLE = { code: "CATEGORIE_INTROUVABLE", message: "Catégorie introuvable" } as const;

// Les 5 endpoints CRUD de la ressource tâches (préfixe /api ajouté dans app.ts)
export const tachesRoutes: FastifyPluginAsync = async (fastify) => {
  const app = fastify.withTypeProvider<FastifyZodOpenApiTypeProvider>();

  app.get(
    "/taches",
    {
      schema: {
        tags: ["Tâches"],
        summary: "Lister les tâches, avec le nom de leur catégorie",
        response: {
          200: z.array(tacheSchema),
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (_request, reply) => {
      const taches = await listerTaches();
      return reply.status(200).send(taches);
    },
  );

  app.get(
    "/taches/:id",
    {
      schema: {
        tags: ["Tâches"],
        summary: "Détail d'une tâche",
        params: idParamsSchema,
        response: {
          200: tacheSchema,
          400: requeteInvalideSchema,
          404: tacheIntrouvableSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const [tache, code] = await trouverTache(request.params.id);
      if (code) {
        if (code === "TACHE_INTROUVABLE") return reply.status(404).send(TACHE_INTROUVABLE);
        return code satisfies never;
      }

      return reply.status(200).send(tache);
    },
  );

  app.post(
    "/taches",
    {
      schema: {
        tags: ["Tâches"],
        summary: "Créer une tâche",
        body: creerTacheSchema,
        response: {
          201: tacheSchema,
          400: z.union([requeteInvalideSchema, categorieIntrouvableSchema]),
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const [tache, code] = await creerTache(UTILISATEUR_ID_PAR_DEFAUT, request.body);
      if (code) {
        if (code === "CATEGORIE_INTROUVABLE") return reply.status(400).send(CATEGORIE_INTROUVABLE);
        return code satisfies never;
      }

      return reply.status(201).send(tache);
    },
  );

  app.put(
    "/taches/:id",
    {
      schema: {
        tags: ["Tâches"],
        summary: "Modifier les champs envoyés d'une tâche (notamment terminee)",
        params: idParamsSchema,
        body: modifierTacheSchema,
        response: {
          200: tacheSchema,
          400: z.union([requeteInvalideSchema, categorieIntrouvableSchema]),
          404: tacheIntrouvableSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const [tache, code] = await modifierTache(request.params.id, request.body);
      if (code) {
        if (code === "TACHE_INTROUVABLE") return reply.status(404).send(TACHE_INTROUVABLE);
        if (code === "CATEGORIE_INTROUVABLE") return reply.status(400).send(CATEGORIE_INTROUVABLE);
        return code satisfies never;
      }

      return reply.status(200).send(tache);
    },
  );

  app.delete(
    "/taches/:id",
    {
      schema: {
        tags: ["Tâches"],
        summary: "Supprimer une tâche",
        params: idParamsSchema,
        response: {
          204: z.null(),
          400: requeteInvalideSchema,
          404: tacheIntrouvableSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const [, code] = await supprimerTache(request.params.id);
      if (code) {
        if (code === "TACHE_INTROUVABLE") return reply.status(404).send(TACHE_INTROUVABLE);
        return code satisfies never;
      }

      return reply.status(204).send(null);
    },
  );
};
