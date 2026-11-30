import { z } from "zod";

import "./zod.js";

const schema = z.object({
  databaseUrl: z.url({ protocol: /^mysql$/ }),
  host: z.string().min(1),
  port: z.coerce.number().int().min(1).max(65535),
});

export type Env = z.output<typeof schema>;

function chargerEnv(): Env {
  const resultat = schema.safeParse({
    databaseUrl: process.env["DATABASE_URL"],
    host: process.env["HOST"],
    port: process.env["PORT"],
  });

  if (!resultat.success) {
    // Pas de logger à ce stade : la configuration est invalide, l'API ne peut pas démarrer
    console.error(`Variables d'environnement invalides (voir .env.example) :\n${z.prettifyError(resultat.error)}`);
    process.exit(1);
  }

  return resultat.data;
}

// Lue et validée une seule fois, au premier import
export const env = chargerEnv();
