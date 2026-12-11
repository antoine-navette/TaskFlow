import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { pool } from "../db.js";
import type { Utilisateur } from "../schemas/auth.schema.js";

type UtilisateurRow = RowDataPacket & Utilisateur & { mot_de_passe: string };

function estEmailDejaUtilise(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "ER_DUP_ENTRY";
}

// Le hachage est fait avant l'appel : le mot de passe en clair n'arrive jamais jusqu'à la base
export async function creerUtilisateur(nom: string, email: string, hachage: string) {
  try {
    const [resultat] = await pool.execute<ResultSetHeader>(
      "INSERT INTO utilisateurs (nom, email, mot_de_passe) VALUES (?, ?, ?)",
      [nom, email, hachage],
    );
    return [{ id: resultat.insertId, nom, email } satisfies Utilisateur, null] as const;
  } catch (err) {
    // Contrainte uq_utilisateurs_email : vérifiée par MySQL, sans risque de doublon entre deux inscriptions simultanées
    if (estEmailDejaUtilise(err)) return [null, "EMAIL_DEJA_UTILISE"] as const;
    throw err;
  }
}

// Renvoie aussi le hachage, pour que la connexion puisse le comparer au mot de passe saisi
export async function trouverUtilisateurParEmail(email: string) {
  const [rows] = await pool.execute<UtilisateurRow[]>(
    "SELECT id, nom, email, mot_de_passe FROM utilisateurs WHERE email = ?",
    [email],
  );
  const row = rows[0];
  if (!row) return null;

  return {
    utilisateur: { id: row.id, nom: row.nom, email: row.email } satisfies Utilisateur,
    hachage: row.mot_de_passe,
  };
}
