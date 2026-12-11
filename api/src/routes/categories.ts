import type { FastifyPluginAsync } from "fastify";
import type { FastifyZodOpenApiSchema, FastifyZodOpenApiTypeProvider } from "fastify-zod-openapi";
import { z } from "zod";

import { verifierToken } from "../middlewares/auth.js";
import { listerCategories } from "../repositories/categories.repository.js";
import { categorieSchema } from "../schemas/categorie.schema.js";
import { erreurServeurSchema, nonAuthentifieSchema } from "../schemas/erreur.schema.js";

// Liste des catégories, pour le choix de la catégorie dans le formulaire d'ajout de l'app.
// Communes à tous les utilisateurs, mais réservées aux utilisateurs connectés, comme le reste de l'API.
export const categoriesRoutes: FastifyPluginAsync = async (fastify) => {
  const app = fastify.withTypeProvider<FastifyZodOpenApiTypeProvider>();
  app.addHook("onRequest", verifierToken);

  app.get(
    "/categories",
    {
      schema: {
        tags: ["Catégories"],
        summary: "Lister les catégories",
        response: {
          200: z.array(categorieSchema),
          401: nonAuthentifieSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (_request, reply) => {
      const categories = await listerCategories();
      return reply.status(200).send(categories);
    },
  );
};
