import { z } from "zod";

// Toutes les erreurs ont la même forme, { code, message }, mais chaque code a son propre schéma :
// la spec OpenAPI (et donc l'app mobile) sait exactement quels codes chaque route peut renvoyer.
function erreurSchema<Code extends string>(code: Code, id: string) {
  return z.object({ code: z.literal(code), message: z.string() }).meta({ id });
}

export const requeteInvalideSchema = erreurSchema("REQUETE_INVALIDE", "RequeteInvalide");
export const tacheIntrouvableSchema = erreurSchema("TACHE_INTROUVABLE", "TacheIntrouvable");
export const categorieIntrouvableSchema = erreurSchema("CATEGORIE_INTROUVABLE", "CategorieIntrouvable");
export const photoManquanteSchema = erreurSchema("PHOTO_MANQUANTE", "PhotoManquante");
export const photoTropLourdeSchema = erreurSchema("PHOTO_TROP_LOURDE", "PhotoTropLourde");
export const formatPhotoInvalideSchema = erreurSchema("FORMAT_PHOTO_INVALIDE", "FormatPhotoInvalide");
export const emailDejaUtiliseSchema = erreurSchema("EMAIL_DEJA_UTILISE", "EmailDejaUtilise");
export const identifiantsInvalidesSchema = erreurSchema("IDENTIFIANTS_INVALIDES", "IdentifiantsInvalides");
export const nonAuthentifieSchema = erreurSchema("NON_AUTHENTIFIE", "NonAuthentifie");
export const routeIntrouvableSchema = erreurSchema("ROUTE_INTROUVABLE", "RouteIntrouvable");
export const erreurServeurSchema = erreurSchema("ERREUR_SERVEUR", "ErreurServeur");

export type RequeteInvalide = z.output<typeof requeteInvalideSchema>;
export type NonAuthentifie = z.output<typeof nonAuthentifieSchema>;
export type RouteIntrouvable = z.output<typeof routeIntrouvableSchema>;
export type ErreurServeur = z.output<typeof erreurServeurSchema>;
