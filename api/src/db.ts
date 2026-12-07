import mysql from "mysql2/promise";

import { env } from "./env.js";

// Pool de connexions vers la base taskflow : les connexions sont ouvertes à la demande puis réutilisées.
// Toutes les requêtes passent par pool.execute(sql, [valeurs]) : ce sont des requêtes préparées (?),
// jamais de valeurs concaténées dans le SQL.
export const pool = mysql.createPool({
  uri: env.databaseUrl,
  // MySQL tourne en UTC dans Docker : les DATETIME (sans fuseau) sont lus et écrits en UTC
  timezone: "Z",
  // Les DECIMAL (latitude, longitude) sont lus comme des nombres JS, et non des chaînes
  decimalNumbers: true,
});
