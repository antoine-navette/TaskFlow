import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";

// Ouvre le détail de la tâche quand l'utilisateur touche un rappel. À utiliser une seule fois, dans le layout racine.
export function useOuvertureNotification() {
  useEffect(() => {
    function ouvrir(reponse: Notifications.NotificationResponse) {
      const tacheId = reponse.notification.request.content.data?.tacheId;
      console.log("[rappels] notification touchée, data :", reponse.notification.request.content.data);
      if (typeof tacheId === "number") router.push({ pathname: "/[id]", params: { id: String(tacheId) } });
      // Sinon, la même notification rouvrirait le détail au prochain montage
      Notifications.clearLastNotificationResponse();
    }

    // Application fermée : c'est le toucher sur la notification qui l'a lancée
    const derniere = Notifications.getLastNotificationResponse();
    if (derniere) ouvrir(derniere);

    // Application ouverte ou en arrière-plan
    const abonnement = Notifications.addNotificationResponseReceivedListener(ouvrir);
    return () => abonnement.remove();
  }, []);
}
