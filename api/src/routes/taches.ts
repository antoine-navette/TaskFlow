import type { FastifyPluginAsync } from "fastify";
import type { FastifyZodOpenApiSchema, FastifyZodOpenApiTypeProvider } from "fastify-zod-openapi";
import { z } from "zod";

import { enregistrerPhoto, extensionPhoto, supprimerPhoto } from "../photos.js";
import {
  creerTache,
  listerTaches,
  modifierPhoto,
  modifierTache,
  supprimerTache,
  trouverTache,
} from "../repositories/taches.repository.js";
import { diffuser } from "../temps-reel.js";
import {
  categorieIntrouvableSchema,
  erreurServeurSchema,
  formatPhotoInvalideSchema,
  photoManquanteSchema,
  photoTropLourdeSchema,
  requeteInvalideSchema,
  tacheIntrouvableSchema,
} from "../schemas/erreur.schema.js";
import {
  creerTacheSchema,
  envoiPhotoSchema,
  idParamsSchema,
  modifierTacheSchema,
  tacheSchema,
} from "../schemas/tache.schema.js";

// En attendant l'authentification (TP6), toutes les tâches créées appartiennent au premier utilisateur
const UTILISATEUR_ID_PAR_DEFAUT = 1;

const TACHE_INTROUVABLE = { code: "TACHE_INTROUVABLE", message: "Tâche introuvable" } as const;
const CATEGORIE_INTROUVABLE = { code: "CATEGORIE_INTROUVABLE", message: "Catégorie introuvable" } as const;
const PHOTO_MANQUANTE = {
  code: "PHOTO_MANQUANTE",
  message: "Une image est attendue dans le champ « photo » (multipart/form-data)",
} as const;
const PHOTO_TROP_LOURDE = { code: "PHOTO_TROP_LOURDE", message: "La photo dépasse 5 Mo" } as const;
const FORMAT_PHOTO_INVALIDE = {
  code: "FORMAT_PHOTO_INVALIDE",
  message: "Seules les images JPEG, PNG et WebP sont acceptées",
} as const;

// Les 5 endpoints CRUD de la ressource tâches, plus l'envoi d'une photo (TP5) (préfixe /api ajouté dans app.ts)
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

      diffuser(app, { type: "tache_creee", tache });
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

      diffuser(app, { type: "tache_modifiee", tache });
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
      const [tache, code] = await supprimerTache(request.params.id);
      if (code) {
        if (code === "TACHE_INTROUVABLE") return reply.status(404).send(TACHE_INTROUVABLE);
        return code satisfies never;
      }

      await supprimerPhoto(tache.photo_url);
      diffuser(app, { type: "tache_supprimee", tache });

      return reply.status(204).send(null);
    },
  );

  app.post(
    "/taches/:id/photo",
    {
      schema: {
        tags: ["Tâches"],
        summary: "Joindre une photo à une tâche (remplace la précédente)",
        consumes: ["multipart/form-data"],
        params: idParamsSchema,
        body: { required: true, content: { "multipart/form-data": { schema: envoiPhotoSchema } } },
        response: {
          200: tacheSchema,
          400: z.union([requeteInvalideSchema, photoManquanteSchema]),
          404: tacheIntrouvableSchema,
          413: photoTropLourdeSchema,
          415: formatPhotoInvalideSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const { id } = request.params;
      const [actuelle, code] = await trouverTache(id);
      if (code) {
        if (code === "TACHE_INTROUVABLE") return reply.status(404).send(TACHE_INTROUVABLE);
        return code satisfies never;
      }

      // Premier fichier de l'envoi (@fastify/multipart en refuse d'autres) ; rien si la requête n'est pas en multipart
      const fichier = request.isMultipart() ? await request.file() : undefined;
      if (!fichier || fichier.fieldname !== "photo") return reply.status(400).send(PHOTO_MANQUANTE);

      // Le type annoncé par le client suffit ici : le fichier n'est jamais exécuté, seulement servi comme image
      const extension = extensionPhoto(fichier.mimetype);
      if (!extension) return reply.status(415).send(FORMAT_PHOTO_INVALIDE);

      const photoUrl = await enregistrerPhoto(id, fichier.file, extension);
      // Au-delà de 5 Mo, @fastify/multipart arrête la lecture sans erreur : le fichier écrit est tronqué
      if (fichier.file.truncated) {
        await supprimerPhoto(photoUrl);
        return reply.status(413).send(PHOTO_TROP_LOURDE);
      }

      const [tache, codePhoto] = await modifierPhoto(id, photoUrl);
      if (codePhoto) {
        // Tâche supprimée pendant l'envoi : la photo ne sert plus à rien
        await supprimerPhoto(photoUrl);
        if (codePhoto === "TACHE_INTROUVABLE") return reply.status(404).send(TACHE_INTROUVABLE);
        return codePhoto satisfies never;
      }

      // L'ancienne photo est remplacée : son fichier est supprimé
      await supprimerPhoto(actuelle.photo_url);
      diffuser(app, { type: "tache_modifiee", tache });
      return reply.status(200).send(tache);
    },
  );
};
