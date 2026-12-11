import type { FastifyPluginAsync } from "fastify";
import type { FastifyZodOpenApiSchema, FastifyZodOpenApiTypeProvider } from "fastify-zod-openapi";

import { hacherMotDePasse, signerToken, verifierMotDePasse } from "../auth.js";
import { creerUtilisateur, trouverUtilisateurParEmail } from "../repositories/utilisateurs.repository.js";
import { connexionSchema, inscriptionSchema, sessionSchema } from "../schemas/auth.schema.js";
import {
  emailDejaUtiliseSchema,
  erreurServeurSchema,
  identifiantsInvalidesSchema,
  requeteInvalideSchema,
} from "../schemas/erreur.schema.js";

const EMAIL_DEJA_UTILISE = { code: "EMAIL_DEJA_UTILISE", message: "Un compte existe déjà avec cet email" } as const;
// Même message que l'email ou le mot de passe soit faux : on ne révèle pas quels emails sont inscrits
const IDENTIFIANTS_INVALIDES = { code: "IDENTIFIANTS_INVALIDES", message: "Email ou mot de passe incorrect" } as const;

// Inscription et connexion (préfixe /api ajouté dans app.ts). Les deux renvoient un token valable 2 h :
// après l'inscription, l'utilisateur est directement connecté.
export const authRoutes: FastifyPluginAsync = async (fastify) => {
  const app = fastify.withTypeProvider<FastifyZodOpenApiTypeProvider>();

  app.post(
    "/inscription",
    {
      schema: {
        tags: ["Authentification"],
        // Seules routes accessibles sans token (voir security dans app.ts)
        security: [],
        summary: "Créer un compte (mot de passe haché avec bcrypt)",
        body: inscriptionSchema,
        response: {
          201: sessionSchema,
          400: requeteInvalideSchema,
          409: emailDejaUtiliseSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const { nom, email, mot_de_passe } = request.body;
      const [utilisateur, code] = await creerUtilisateur(nom, email, await hacherMotDePasse(mot_de_passe));
      if (code) {
        if (code === "EMAIL_DEJA_UTILISE") return reply.status(409).send(EMAIL_DEJA_UTILISE);
        return code satisfies never;
      }

      return reply.status(201).send({ token: signerToken(utilisateur.id), utilisateur });
    },
  );

  app.post(
    "/connexion",
    {
      schema: {
        tags: ["Authentification"],
        // Seules routes accessibles sans token (voir security dans app.ts)
        security: [],
        summary: "Se connecter : renvoie un token JWT valable 2 h",
        body: connexionSchema,
        response: {
          200: sessionSchema,
          400: requeteInvalideSchema,
          401: identifiantsInvalidesSchema,
          500: erreurServeurSchema,
        },
      } satisfies FastifyZodOpenApiSchema,
    },
    async (request, reply) => {
      const { email, mot_de_passe } = request.body;
      const trouve = await trouverUtilisateurParEmail(email);
      // Comparaison faite même si l'email est inconnu, avant le test de trouve (voir verifierMotDePasse)
      const valide = await verifierMotDePasse(mot_de_passe, trouve?.hachage ?? null);
      if (!trouve || !valide) return reply.status(401).send(IDENTIFIANTS_INVALIDES);

      return reply.status(200).send({ token: signerToken(trouve.utilisateur.id), utilisateur: trouve.utilisateur });
    },
  );
};
