import { z } from "zod";

// Messages de validation de zod en français (« Entrée invalide… »). Importé par chaque module qui valide
// (env.ts, app.ts) : la configuration est ainsi appliquée avant toute validation, quel que soit l'ordre des imports.
z.config(z.locales.fr());
