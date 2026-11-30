import { buildApp } from "./app.js";
import { env } from "./env.js";

const app = buildApp({ logger: true });

try {
  await app.listen({ host: env.host, port: env.port });
} catch (err) {
  app.log.fatal({ err }, "Impossible de démarrer le serveur");
  process.exit(1);
}

// Arrêt propre (Ctrl+C, docker stop…) : termine les requêtes en cours et ferme le pool MySQL
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    process.exit(0);
  });
}
