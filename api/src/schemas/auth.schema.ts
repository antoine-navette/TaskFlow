import { z } from "zod";

// bcrypt ne prend en compte que les 72 premiers octets du mot de passe : au-delà, la fin serait ignorée sans le dire
const OCTETS_MAX_MOT_DE_PASSE = 72;

// Comparé en minuscules : « Antoine@Example.com » et « antoine@example.com » sont le même compte
const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(255));

export const inscriptionSchema = z
  .object({
    nom: z.string().trim().min(1).max(100),
    email: emailSchema,
    mot_de_passe: z
      .string()
      .min(8)
      .refine((motDePasse) => Buffer.byteLength(motDePasse) <= OCTETS_MAX_MOT_DE_PASSE, {
        message: `Le mot de passe ne doit pas dépasser ${OCTETS_MAX_MOT_DE_PASSE} octets`,
      }),
  })
  .meta({ id: "Inscription" });

// Aucune règle de format à la connexion : un email ou un mot de passe faux donne simplement 401
export const connexionSchema = z
  .object({
    email: z.string().trim().toLowerCase(),
    mot_de_passe: z.string(),
  })
  .meta({ id: "Connexion" });

export const utilisateurSchema = z
  .object({
    id: z.int().positive(),
    nom: z.string(),
    email: z.string(),
  })
  .meta({ id: "Utilisateur" });

export const sessionSchema = z
  .object({
    token: z.string(),
    utilisateur: utilisateurSchema,
  })
  .meta({ id: "Session" });

export type Inscription = z.output<typeof inscriptionSchema>;
export type Utilisateur = z.output<typeof utilisateurSchema>;
