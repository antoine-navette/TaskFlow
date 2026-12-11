import Constants from "expo-constants";
import { File } from "expo-file-system";
import createClient from "openapi-fetch";

import type { components, paths } from "../../types.gen";

export type Tache = components["schemas"]["Tache"];
export type Categorie = components["schemas"]["Categorie"];
export type CreerTache = components["schemas"]["CreerTache"];
export type ModifierTache = components["schemas"]["ModifierTache"];
export type Session = components["schemas"]["Session"];
export type Utilisateur = components["schemas"]["Utilisateur"];

// L'API tourne sur la même machine que le serveur Expo. En développement, hostUri vaut par exemple
// "192.168.1.10:8081" : c'est l'adresse IP locale par laquelle le téléphone joint déjà l'ordinateur
// ("localhost" désignerait le téléphone lui-même). On garde l'hôte et on remplace le port par celui de l'API.
const HOTE = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
export const API_URL = `http://${HOTE}:3000`;
// Temps réel (TP5) : même serveur, en WebSocket
export const WS_URL = `ws://${HOTE}:3000/ws`;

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

// Token de l'utilisateur connecté (TP6), tenu à jour par le SessionProvider. Équivalent de l'intercepteur axios
// de l'énoncé : un middleware d'openapi-fetch l'ajoute à chaque requête, dans l'en-tête Authorization.
let token: string | null = null;
let onSessionExpiree: (() => void) | null = null;

export function definirToken(nouveauToken: string | null) {
  token = nouveauToken;
}

// Appelée quand l'API refuse le token envoyé (expiré, ou secret de l'API changé) : il faut se reconnecter
export function surSessionExpiree(rappel: () => void) {
  onSessionExpiree = rappel;
}

// Aussi utilisée par le temps réel, quand l'API ferme le WebSocket à l'expiration du token
export function signalerSessionExpiree() {
  // Déjà déconnecté (une autre requête refusée l'a signalé juste avant) : rien à faire
  if (token) onSessionExpiree?.();
}

// Les deux fonctions ne renvoient rien : openapi-fetch garde alors la requête (modifiée en place) et la réponse.
// Renvoyer la réponse elle-même échouerait : celle du fetch d'Expo n'est pas une instance du Response global,
// qu'openapi-fetch exige de tout ce qu'on lui renvoie.
http.use({
  onRequest({ request }) {
    if (token) request.headers.set("Authorization", `Bearer ${token}`);
  },
  onResponse({ request, response }) {
    // Seulement si la requête portait le token actuel : une erreur de connexion (mauvais mot de passe, sans token)
    // n'est pas une session expirée, et plusieurs requêtes refusées en même temps ne déconnectent qu'une fois
    if (response.status === 401 && token && request.headers.get("Authorization") === `Bearer ${token}`) {
      signalerSessionExpiree();
    }
  },
});

// Chaque fonction renvoie [résultat, null] ou [null, code d'erreur], comme le repository de l'API.
// Les codes viennent de la spec OpenAPI, plus RESEAU_INDISPONIBLE quand l'API n'a pas répondu.
const RESEAU_INDISPONIBLE = "RESEAU_INDISPONIBLE";

// L'API n'a pas répondu (ou la requête a échoué avant de partir) : l'utilisateur voit RESEAU_INDISPONIBLE,
// le développeur voit la vraie erreur dans le terminal d'Expo
function echecReseau(err: unknown) {
  if (__DEV__) console.warn("Requête vers l'API échouée :", err);
  return null;
}

export async function connexion(email: string, motDePasse: string) {
  const reponse = await http.POST("/api/connexion", { body: { email, mot_de_passe: motDePasse } }).catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function inscription(nom: string, email: string, motDePasse: string) {
  const reponse = await http
    .POST("/api/inscription", { body: { nom, email, mot_de_passe: motDePasse } })
    .catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function getTaches() {
  const reponse = await http.GET("/api/taches").catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function getTache(id: number) {
  const reponse = await http.GET("/api/taches/{id}", { params: { path: { id } } }).catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function creerTache(tache: CreerTache) {
  const reponse = await http.POST("/api/taches", { body: tache }).catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function modifierTache(id: number, champs: ModifierTache) {
  const reponse = await http.PUT("/api/taches/{id}", { params: { path: { id } }, body: champs }).catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

// Rien à renvoyer en cas de succès (204) : seulement le code d'erreur, ou null
export async function supprimerTache(id: number) {
  const reponse = await http.DELETE("/api/taches/{id}", { params: { path: { id } } }).catch(echecReseau);
  if (!reponse) return RESEAU_INDISPONIBLE;
  if (reponse.error) return reponse.error.code;

  return null;
}

// Envoie la photo (fichier local, déjà compressé) en multipart/form-data, dans le champ « photo ».
// On ne fixe pas l'en-tête Content-Type : fetch l'écrit lui-même, avec la frontière (boundary) entre les parties.
export async function envoyerPhoto(tacheId: number, uri: string) {
  const reponse = await http
    .POST("/api/taches/{id}/photo", {
      params: { path: { id: tacheId } },
      body: { photo: uri },
      // Le fetch d'Expo (SDK 58) n'accepte pas l'objet { uri, name, type } de React Native : on joint un File,
      // qui lit le fichier et fournit son nom (photo.jpg) et son type (image/jpeg)
      bodySerializer: ({ photo }) => {
        const donnees = new FormData();
        donnees.append("photo", new File(photo));
        return donnees;
      },
    })
    .catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

export async function getCategories() {
  const reponse = await http.GET("/api/categories").catch(echecReseau);
  if (!reponse) return [null, RESEAU_INDISPONIBLE] as const;
  if (reponse.error) return [null, reponse.error.code] as const;

  return [reponse.data, null] as const;
}

// Messages affichés à l'utilisateur, pour tous les codes que l'API (ou le réseau) peut renvoyer
const MESSAGES = {
  RESEAU_INDISPONIBLE: `Impossible de joindre l'API (${API_URL}). Vérifiez qu'elle est lancée et que le téléphone est sur le même réseau.`,
  REQUETE_INVALIDE: "Les informations envoyées sont invalides.",
  TACHE_INTROUVABLE: "Cette tâche n'existe plus.",
  CATEGORIE_INTROUVABLE: "Cette catégorie n'existe plus.",
  PHOTO_MANQUANTE: "Aucune photo n'a été reçue.",
  PHOTO_TROP_LOURDE: "La photo dépasse 5 Mo.",
  FORMAT_PHOTO_INVALIDE: "Seules les images JPEG, PNG et WebP sont acceptées.",
  NON_AUTHENTIFIE: "Votre session a expiré : reconnectez-vous.",
  IDENTIFIANTS_INVALIDES: "Email ou mot de passe incorrect.",
  EMAIL_DEJA_UTILISE: "Un compte existe déjà avec cet email.",
  ERREUR_SERVEUR: "Erreur du serveur, réessayez plus tard.",
} as const;

export type CodeErreur = keyof typeof MESSAGES;

export function messageErreur(code: CodeErreur) {
  return MESSAGES[code];
}
