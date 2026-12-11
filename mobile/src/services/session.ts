import * as SecureStore from "expo-secure-store";

import type { Session } from "@/services/api";

// La session (token + utilisateur) est rangée dans SecureStore, le stockage chiffré du téléphone
// (Keychain sur iOS, Keystore sur Android), et non dans AsyncStorage, lisible en clair par qui accède aux fichiers
// de l'application. Elle survit à la fermeture de l'application : pas besoin de se reconnecter à chaque lancement.
const CLE = "session";

export async function enregistrerSession(session: Session) {
  await SecureStore.setItemAsync(CLE, JSON.stringify(session));
}

// Le contenu d'un JWT est lisible sans le secret (seule la signature en dépend) : on y lit sa date d'expiration
function estExpire(token: string) {
  try {
    // base64url → base64 classique, avec le remplissage « = » que tous les atob n'acceptent pas d'omettre
    const contenu = (token.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/");
    const { exp }: { exp?: unknown } = JSON.parse(atob(contenu.padEnd(Math.ceil(contenu.length / 4) * 4, "=")));
    return typeof exp !== "number" || exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

// null si personne n'est connecté, si la valeur stockée est illisible, ou si le token a expiré depuis
// (application rouverte le lendemain) : l'utilisateur arrive directement sur la connexion
export async function lireSession(): Promise<Session | null> {
  const valeur = await SecureStore.getItemAsync(CLE).catch(() => null);
  if (!valeur) return null;
  try {
    const session: unknown = JSON.parse(valeur);
    if (
      typeof session === "object" &&
      session !== null &&
      "token" in session &&
      typeof session.token === "string" &&
      "utilisateur" in session &&
      !estExpire(session.token)
    ) {
      return session as Session;
    }
  } catch {
    // Valeur corrompue : traitée comme une absence de session
  }
  return null;
}

export async function supprimerSession() {
  await SecureStore.deleteItemAsync(CLE);
}
