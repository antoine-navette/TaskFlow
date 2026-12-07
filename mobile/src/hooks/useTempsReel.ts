import { useEffect, useRef } from "react";

import { WS_URL, type Tache } from "@/services/api";

// Événement diffusé par l'API à chaque création, modification ou suppression de tâche (voir api/src/temps-reel.ts)
export type EvenementTache = {
  type: "tache_creee" | "tache_modifiee" | "tache_supprimee";
  tache: Tache;
};

const TYPES = new Set(["tache_creee", "tache_modifiee", "tache_supprimee"]);
const DELAI_INITIAL = 1000; // ms
const DELAI_MAX = 30_000; // ms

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
export function useTempsReel(onEvenement: (evenement: EvenementTache) => void, onReconnexion?: () => void) {
  // Toujours les dernières fonctions reçues, sans relancer la connexion quand elles changent
  const rappels = useRef({ onEvenement, onReconnexion });
  useEffect(() => {
    rappels.current = { onEvenement, onReconnexion };
  });

  useEffect(() => {
    let socket: WebSocket | null = null;
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    let tentatives = 0;
    let dejaConnecte = false;
    let actif = true;

    function connecter() {
      socket = new WebSocket(WS_URL);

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
      socket.onclose = () => {
        if (!actif) return;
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
  }, []);
}
