import Constants from "expo-constants";
import createClient from "openapi-fetch";

import type { components, paths } from "../../types.gen";

export type Tache = components["schemas"]["Tache"];
export type Categorie = components["schemas"]["Categorie"];
export type CreerTache = components["schemas"]["CreerTache"];
export type ModifierTache = components["schemas"]["ModifierTache"];

// L'API tourne sur la même machine que le serveur Expo. En développement, hostUri vaut par exemple
// "192.168.1.10:8081" : c'est l'adresse IP locale par laquelle le téléphone joint déjà l'ordinateur
// ("localhost" désignerait le téléphone lui-même). On garde l'hôte et on remplace le port par celui de l'API.
const HOTE = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
export const API_URL = `http://${HOTE}:3000`;

// Au-delà, on abandonne plutôt que de laisser l'écran charger indéfiniment (mauvaise IP, Wi-Fi différent…)
const DELAI_MAX = 10_000;

const http = createClient<paths>({
  baseUrl: API_URL,
  fetch: (request) => {
    const controleur = new AbortController();
    const minuteur = setTimeout(() => controleur.abort(), DELAI_MAX);
    return fetch(request, { signal: controleur.signal }).finally(() => clearTimeout(minuteur));
  },
});

// Chaque fonction renvoie [résultat, null] ou [null, code d'erreur], comme le repository de l'API.
// Les codes viennent de la spec OpenAPI, plus RESEAU_INDISPONIBLE quand l'API n'a pas répondu.
const RESEAU_INDISPONIBLE = "RESEAU_INDISPONIBLE";

export async function getTaches() {
  const reponse = await http.GET("/api/taches").catch(() => null);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function getTache(id: number) {
  const reponse = await http.GET("/api/taches/{id}", { params: { path: { id } } }).catch(() => null);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function creerTache(tache: CreerTache) {
  const reponse = await http.POST("/api/taches", { body: tache }).catch(() => null);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function modifierTache(id: number, champs: ModifierTache) {
  const reponse = await http.PUT("/api/taches/{id}", { params: { path: { id } }, body: champs }).catch(() => null);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

// Rien à renvoyer en cas de succès (204) : seulement le code d'erreur, ou null
export async function supprimerTache(id: number) {
  const reponse = await http.DELETE("/api/taches/{id}", { params: { path: { id } } }).catch(() => null);
  if (!reponse) return RESEAU_INDISPONIBLE;
  if (reponse.error) return reponse.error.code;

  return null;
}

export async function getCategories() {
  const reponse = await http.GET("/api/categories").catch(() => null);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

// Messages affichés à l'utilisateur, pour tous les codes que l'API (ou le réseau) peut renvoyer
const MESSAGES = {
  RESEAU_INDISPONIBLE: `Impossible de joindre l'API (${API_URL}). Vérifie qu'elle est lancée et que le téléphone est sur le même réseau.`,
  REQUETE_INVALIDE: "Les informations envoyées sont invalides.",
  TACHE_INTROUVABLE: "Cette tâche n'existe plus.",
  CATEGORIE_INTROUVABLE: "Cette catégorie n'existe plus.",
  ERREUR_SERVEUR: "Erreur du serveur, réessaie plus tard.",
} as const;

export type CodeErreur = keyof typeof MESSAGES;

export function messageErreur(code: CodeErreur) {
  return MESSAGES[code];
}
