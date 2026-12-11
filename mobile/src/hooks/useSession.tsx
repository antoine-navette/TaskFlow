import { createContext, use, useEffect, useState, type PropsWithChildren } from "react";

import { definirToken, surSessionExpiree, type Session } from "@/services/api";
import { annulerTousLesRappels } from "@/services/notifications";
import { enregistrerSession, lireSession, supprimerSession } from "@/services/session";

// Session de l'utilisateur connecté, partagée par toute l'application. Le layout racine s'en sert pour choisir
// entre les écrans d'authentification et l'application (navigation conditionnelle).
type ContexteSession = {
  // Vrai le temps de relire SecureStore au lancement (l'écran de démarrage reste affiché)
  chargement: boolean;
  session: Session | null;
  // Vrai si la dernière déconnexion vient d'un token refusé par l'API : l'écran de connexion l'explique
  sessionExpiree: boolean;
  connecter: (session: Session) => Promise<void>;
  deconnecter: () => Promise<void>;
};

const Contexte = createContext<ContexteSession | null>(null);

export function useSession() {
  const contexte = use(Contexte);
  if (!contexte) throw new Error("useSession doit être utilisé dans un <SessionProvider>");
  return contexte;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [chargement, setChargement] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionExpiree, setSessionExpiree] = useState(false);

  // Le token est transmis au client API avant tout changement d'écran : les premières requêtes l'ont déjà
  async function connecter(nouvelle: Session) {
    await enregistrerSession(nouvelle);
    definirToken(nouvelle.token);
    setSession(nouvelle);
    setSessionExpiree(false);
  }

  async function deconnecter() {
    definirToken(null);
    setSession(null);
    await supprimerSession();
    await annulerTousLesRappels().catch(() => undefined);
  }

  useEffect(() => {
    void lireSession().then((enregistree) => {
      definirToken(enregistree?.token ?? null);
      setSession(enregistree);
      setChargement(false);
    });
  }, []);

  // Token refusé par l'API (expiré au bout de 2 h) : retour à la connexion, qui en affiche la raison
  useEffect(() => {
    surSessionExpiree(() => {
      setSessionExpiree(true);
      void deconnecter();
    });
  });

  return <Contexte value={{ chargement, session, sessionExpiree, connecter, deconnecter }}>{children}</Contexte>;
}
