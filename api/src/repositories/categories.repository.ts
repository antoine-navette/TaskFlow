import type { RowDataPacket } from "mysql2/promise";

import { pool } from "../db.js";
import type { Categorie } from "../schemas/categorie.schema.js";

type CategorieRow = RowDataPacket & Categorie;

export async function listerCategories(): Promise<Categorie[]> {
  const [rows] = await pool.execute<CategorieRow[]>("SELECT id, nom, couleur FROM categories ORDER BY nom");
  return rows.map(({ id, nom, couleur }) => ({ id, nom, couleur }));
}
