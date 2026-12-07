import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { unlink } from "node:fs/promises";
import { basename, join } from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

// Photos jointes aux tâches : enregistrées dans api/uploads/ (non versionné), servies en statique sous /uploads/
// (voir app.ts). La base ne garde que le chemin public, ex. /uploads/tache-3-1b9d….jpg
export const DOSSIER_UPLOADS = join(import.meta.dirname, "..", "uploads");
export const PREFIXE_UPLOADS = "/uploads/";
export const TAILLE_MAX_PHOTO = 5 * 1024 * 1024; // 5 Mo

// Types d'image acceptés, avec l'extension du fichier enregistré
const EXTENSIONS = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

export function extensionPhoto(mimetype: string) {
  return EXTENSIONS.get(mimetype) ?? null;
}

// Écrit le fichier reçu au fil de l'eau (sans le garder en mémoire) et renvoie son chemin public.
// Si l'envoi échoue en route (connexion coupée…), le fichier incomplet est supprimé.
export async function enregistrerPhoto(tacheId: number, flux: Readable, extension: string) {
  // Nom aléatoire : impossible à deviner, et jamais celui choisi par le client
  const nom = `tache-${tacheId}-${randomUUID()}${extension}`;
  const chemin = join(DOSSIER_UPLOADS, nom);
  try {
    await pipeline(flux, createWriteStream(chemin));
  } catch (err) {
    await unlink(chemin).catch(() => undefined);
    throw err;
  }
  return `${PREFIXE_UPLOADS}${nom}`;
}

// Supprime le fichier d'une photo remplacée ou d'une tâche supprimée (fichier déjà absent : rien à faire)
export async function supprimerPhoto(photoUrl: string | null) {
  if (!photoUrl?.startsWith(PREFIXE_UPLOADS)) return;
  await unlink(join(DOSSIER_UPLOADS, basename(photoUrl))).catch(() => undefined);
}
