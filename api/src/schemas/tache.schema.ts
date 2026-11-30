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
  })
  .meta({ id: "Tache" });

export type Tache = z.output<typeof tacheSchema>;

const titreSchema = z.string().trim().min(1, "Le titre est obligatoire").max(255);
const descriptionSchema = z.string().trim().max(5000).nullable();
const categorieIdSchema = z.int().positive().nullable();

// Corps de POST /api/taches : seul le titre est obligatoire
export const creerTacheSchema = z
  .object({
    titre: titreSchema,
    description: descriptionSchema.optional(),
    categorie_id: categorieIdSchema.optional(),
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
