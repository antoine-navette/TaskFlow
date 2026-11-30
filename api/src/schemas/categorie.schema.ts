import { z } from "zod";

export const categorieSchema = z
  .object({
    id: z.int().positive(),
    nom: z.string(),
    couleur: z.string(),
  })
  .meta({ id: "Categorie" });

export type Categorie = z.output<typeof categorieSchema>;
