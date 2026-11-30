import { writeFile } from "node:fs/promises";

import { buildApp } from "../src/app.js";

// Génère openapi.json à partir des schémas zod des routes, sans démarrer le serveur ni interroger la base.
// L'app mobile en tire ses types (npm run api:generate dans mobile/).
const app = buildApp();
await app.ready();
await writeFile(new URL("../openapi.json", import.meta.url), JSON.stringify(app.swagger(), null, 2) + "\n");
await app.close();

console.log("Spec OpenAPI écrite dans openapi.json");
