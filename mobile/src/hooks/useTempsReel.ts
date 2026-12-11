import { useEffect, useRef } from "react";

import { useSession } from "@/hooks/useSession";
import { signalerSessionExpiree, WS_URL, type Tache } from "@/services/api";

// Événement diffusé par l'API à chaque création, modification ou suppression de tâche (voir api/src/temps-reel.ts)
export type EvenementTache = {
  type: "tache_creee" | "tache_modifiee" | "tache_supprimee";
  tache: Tache;
};

const TYPES = new Set(["tache_creee", "tache_modifiee", "tache_supprimee"]);
const DELAI_INITIAL = 1000; // ms
const DELAI_MAX = 30_000; // ms
// Code de fermeture envoyé par l'API quand le token expire (voir api/src/temps-reel.ts)
const CODE_TOKEN_EXPIRE = 4001;

// Le WebSocket de React Native accepte des en-têtes HTTP pour la requête d'ouverture (3e argument), ce que
// ses types, repris du navigateur, ne déclarent pas. C'est ainsi que le token est envoyé : dans l'URL (?token=…),
// il finirait dans les logs du serveur.
type WebSocketAvecEntetes = new (
  url: string,
  protocoles: string | string[] | undefined,
  options: { headers: Record<string, string> },
) => WebSocket;
const WebSocketNatif = WebSocket as unknown as WebSocketAvecEntetes;

function lireEvenement(donnees: unknown): EvenementTache | null {
  if (typeof donnees !== "string") return null;
  try {
    const evenement: unknown = JSON.parse(donnees);
    if (typeof evenement === "object" && evenement !== null && "type" in evenement && "tache" in evenement) {
      if (TYPES.has(String(evenement.type))) return evenement as EvenementTache;
    }
  } catch {
    // Message illisible : ignoré
  }
  return null;
}

// Reste connecté au WebSocket de l'API et appelle onEvenement pour chaque événement reçu.
// Si la connexion tombe (API redémarrée, réseau coupé…), nouvelle tentative après 1 s, puis 2 s, 4 s… jusqu'à 30 s
// entre deux tentatives, pour ne pas inonder un serveur indisponible. onReconnexion est appelée quand la connexion
// revient : les événements diffusés pendant la coupure ont été perdus, il faut recharger la liste.
// La connexion est authentifiée par le token de la session (TP6) : l'API n'envoie que les événements des tâches
// de l'utilisateur connecté. Quand le token expire, l'API ferme la connexion et l'application revient à la connexion.
export function useTempsReel(onEvenement: (evenement: EvenementTache) => void, onReconnexion?: () => void) {
  const token = useSession().session?.token ?? null;

  // Toujours les dernières fonctions reçues, sans relancer la connexion quand elles changent
  const rappels = useRef({ onEvenement, onReconnexion });
  useEffect(() => {
    rappels.current = { onEvenement, onReconnexion };
  });

  // Relancé à chaque changement de session : la connexion d'un utilisateur ne sert jamais au suivant
  useEffect(() => {
    if (!token) return;

    let socket: WebSocket | null = null;
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    let tentatives = 0;
    let dejaConnecte = false;
    let actif = true;

    function connecter() {
      socket = new WebSocketNatif(WS_URL, undefined, { headers: { Authorization: `Bearer ${token}` } });

      socket.onopen = () => {
        tentatives = 0;
        if (dejaConnecte) rappels.current.onReconnexion?.();
        dejaConnecte = true;
      };

      socket.onmessage = (message) => {
        const evenement = lireEvenement(message.data);
        if (evenement) rappels.current.onEvenement(evenement);
      };

      // Appelé après chaque fermeture, y compris quand la connexion n'a jamais abouti (onerror est suivi de onclose)
      socket.onclose = (evenement) => {
        if (!actif) return;
        if (evenement.code === CODE_TOKEN_EXPIRE) {
          signalerSessionExpiree();
          return;
        }
        const delai = Math.min(DELAI_INITIAL * 2 ** tentatives, DELAI_MAX);
        tentatives += 1;
        minuteur = setTimeout(connecter, delai);
      };
    }

    connecter();

    // Démontage : plus de reconnexion, et la connexion en cours est fermée
    return () => {
      actif = false;
      clearTimeout(minuteur);
      socket?.close();
    };
  }, [token]);
}
