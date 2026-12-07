import { z } from "zod";

// Tâche telle que renvoyée par l'API, avec le nom de sa catégorie (JOIN)
export const tacheSchema = z
  .object({
    id: z.int().positive(),
    titre: z.string(),
    description: z.string().nullable(),
    terminee: z.boolean(),
    date_creation: z.iso.datetime(),
    utilisateur_id: z.int().positive(),
    categorie_id: z.int().positive().nullable(),
    categorie: z.string().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    adresse: z.string().nullable(),
    // Chemin de la photo sur l'API (ex. /uploads/tache-3-….jpg), à préfixer par l'adresse du serveur
    photo_url: z.string().nullable(),
    date_echeance: z.iso.datetime().nullable(),
  })
  .meta({ id: "Tache" });

export type Tache = z.output<typeof tacheSchema>;

const titreSchema = z.string().trim().min(1, "Le titre est obligatoire").max(255);
const descriptionSchema = z.string().trim().max(5000).nullable();
const categorieIdSchema = z.int().positive().nullable();
// Lieu (TP5) : coordonnées en degrés décimaux, adresse lisible obtenue par géocodage inverse côté application
const latitudeSchema = z.number().min(-90).max(90).nullable();
const longitudeSchema = z.number().min(-180).max(180).nullable();
const adresseSchema = z.string().trim().max(255).nullable();
// Échéance (TP5) : date ISO 8601 avec fuseau (ex. 2026-11-06T09:00:00.000Z), enregistrée en UTC
const dateEcheanceSchema = z.iso.datetime({ offset: true }).nullable();

// Corps de POST /api/taches : seul le titre est obligatoire
export const creerTacheSchema = z
  .object({
    titre: titreSchema,
    description: descriptionSchema.optional(),
    categorie_id: categorieIdSchema.optional(),
    latitude: latitudeSchema.optional(),
    longitude: longitudeSchema.optional(),
    adresse: adresseSchema.optional(),
    date_echeance: dateEcheanceSchema.optional(),
  })
  // Même règle que la contrainte ck_taches_coordonnees : les deux coordonnées, ou aucune
  .refine((tache) => (tache.latitude == null) === (tache.longitude == null), {
    message: "La latitude et la longitude vont ensemble",
    path: ["longitude"],
  })
  .meta({ id: "CreerTache" });

export type CreerTache = z.output<typeof creerTacheSchema>;

// Corps de PUT /api/taches/:id : seuls les champs envoyés sont modifiés (au moins un)
export const modifierTacheSchema = z
  .object({
    titre: titreSchema.optional(),
    description: descriptionSchema.optional(),
    terminee: z.boolean().optional(),
    categorie_id: categorieIdSchema.optional(),
  })
  .refine((champs) => Object.keys(champs).length > 0, "Au moins un champ à modifier est attendu")
  .meta({ id: "ModifierTache" });

export type ModifierTache = z.output<typeof modifierTacheSchema>;

export const idParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// Corps de POST /api/taches/:id/photo. Fastify validerait le corps décrit pour multipart/form-data, mais il est vide :
// le fichier n'est pas chargé dans request.body, il est lu en flux par la route (champ, type et taille vérifiés
// par la route et @fastify/multipart). D'où un schéma qui accepte tout, et une forme décrite pour OpenAPI seulement.
export const envoiPhotoSchema = z.unknown().meta({
  id: "EnvoiPhoto",
  override: {
    type: "object",
    required: ["photo"],
    properties: {
      photo: { type: "string", format: "binary", description: "Image JPEG, PNG ou WebP, 5 Mo au plus" },
    },
  },
});
