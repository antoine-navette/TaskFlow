import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { pool } from "../db.js";
import type { CreerTache, ModifierTache, Tache } from "../schemas/tache.schema.js";

// Accès aux données des tâches. Toutes les requêtes sont préparées : les valeurs passent par les ?,
// jamais par concaténation dans le SQL.
// Les cas prévus (tâche ou catégorie introuvable) sont renvoyés sous forme de tuple [résultat, code d'erreur] ;
// seules les erreurs imprévues (base injoignable…) sont levées, et finissent en 500.
// Chaque fonction reçoit l'utilisateur connecté et ne touche qu'à ses tâches : celle d'un autre utilisateur
// est traitée comme introuvable, sans révéler qu'elle existe.

type TacheRow = RowDataPacket & {
  id: number;
  titre: string;
  description: string | null;
  terminee: number;
  date_creation: Date;
  utilisateur_id: number;
  categorie_id: number | null;
  categorie: string | null;
  latitude: number | null;
  longitude: number | null;
  adresse: string | null;
  photo_url: string | null;
  date_echeance: Date | null;
};

const SELECT_TACHES = `
  SELECT t.id, t.titre, t.description, t.terminee, t.date_creation,
         t.utilisateur_id, t.categorie_id, c.nom AS categorie,
         t.latitude, t.longitude, t.adresse, t.photo_url, t.date_echeance
  FROM taches t
  LEFT JOIN categories c ON c.id = t.categorie_id
`;

// Ligne SQL → objet de l'API : MySQL renvoie le BOOLEAN sous forme de 0/1 et le DATETIME sous forme de Date
function versTache(row: TacheRow): Tache {
  return {
    id: row.id,
    titre: row.titre,
    description: row.description,
    terminee: row.terminee === 1,
    date_creation: row.date_creation.toISOString(),
    utilisateur_id: row.utilisateur_id,
    categorie_id: row.categorie_id,
    categorie: row.categorie,
    latitude: row.latitude,
    longitude: row.longitude,
    adresse: row.adresse,
    photo_url: row.photo_url,
    date_echeance: row.date_echeance?.toISOString() ?? null,
  };
}

// MySQL a refusé la clé étrangère categorie_id : la catégorie n'existe pas
function estCategorieIntrouvable(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "ER_NO_REFERENCED_ROW_2";
}

export async function listerTaches(utilisateurId: number) {
  const [rows] = await pool.execute<TacheRow[]>(
    `${SELECT_TACHES} WHERE t.utilisateur_id = ? ORDER BY t.date_creation DESC, t.id DESC`,
    [utilisateurId],
  );
  return rows.map(versTache);
}

export async function trouverTache(utilisateurId: number, id: number) {
  const [rows] = await pool.execute<TacheRow[]>(`${SELECT_TACHES} WHERE t.id = ? AND t.utilisateur_id = ?`, [
    id,
    utilisateurId,
  ]);
  const row = rows[0];
  if (!row) return [null, "TACHE_INTROUVABLE"] as const;

  return [versTache(row), null] as const;
}

export async function creerTache(
  utilisateurId: number,
  { titre, description, categorie_id, latitude, longitude, adresse, date_echeance }: CreerTache,
) {
  let insertId: number;
  try {
    const [resultat] = await pool.execute<ResultSetHeader>(
      `INSERT INTO taches (titre, description, utilisateur_id, categorie_id, latitude, longitude, adresse, date_echeance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        titre,
        description ?? null,
        utilisateurId,
        categorie_id ?? null,
        latitude ?? null,
        longitude ?? null,
        // Une adresse vide (géocodage sans résultat) est enregistrée comme absente
        adresse || null,
        // Date JS : mysql2 l'écrit en UTC (timezone "Z" dans db.ts)
        date_echeance ? new Date(date_echeance) : null,
      ],
    );
    insertId = resultat.insertId;
  } catch (err) {
    if (estCategorieIntrouvable(err)) return [null, "CATEGORIE_INTROUVABLE"] as const;
    throw err;
  }

  const [tache] = await trouverTache(utilisateurId, insertId);
  if (!tache) throw new Error(`Tâche ${insertId} introuvable juste après sa création`);

  return [tache, null] as const;
}

// Les champs absents gardent leur valeur actuelle : une seule requête UPDATE fixe, sans SQL construit dynamiquement
export async function modifierTache(utilisateurId: number, id: number, champs: ModifierTache) {
  const [actuelle, code] = await trouverTache(utilisateurId, id);
  if (code) return [null, code] as const;

  try {
    await pool.execute(
      `UPDATE taches SET titre = ?, description = ?, terminee = ?, categorie_id = ?
       WHERE id = ? AND utilisateur_id = ?`,
      [
        champs.titre ?? actuelle.titre,
        champs.description !== undefined ? champs.description : actuelle.description,
        champs.terminee ?? actuelle.terminee,
        champs.categorie_id !== undefined ? champs.categorie_id : actuelle.categorie_id,
        id,
        utilisateurId,
      ],
    );
  } catch (err) {
    if (estCategorieIntrouvable(err)) return [null, "CATEGORIE_INTROUVABLE"] as const;
    throw err;
  }

  const [tache] = await trouverTache(utilisateurId, id);
  if (!tache) throw new Error(`Tâche ${id} introuvable juste après sa modification`);

  return [tache, null] as const;
}

export async function modifierPhoto(utilisateurId: number, id: number, photoUrl: string) {
  const [resultat] = await pool.execute<ResultSetHeader>(
    "UPDATE taches SET photo_url = ? WHERE id = ? AND utilisateur_id = ?",
    [photoUrl, id, utilisateurId],
  );
  if (resultat.affectedRows === 0) return [null, "TACHE_INTROUVABLE"] as const;

  const [tache] = await trouverTache(utilisateurId, id);
  if (!tache) throw new Error(`Tâche ${id} introuvable juste après l'ajout de sa photo`);

  return [tache, null] as const;
}

export async function supprimerTache(utilisateurId: number, id: number) {
  const [tache, code] = await trouverTache(utilisateurId, id);
  if (code) return [null, code] as const;

  await pool.execute("DELETE FROM taches WHERE id = ? AND utilisateur_id = ?", [id, utilisateurId]);

  return [tache, null] as const;
}
