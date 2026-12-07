import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import type { Tache } from "@/services/api";
import { signalerRefus } from "@/services/permissions";

// Rappels d'échéance : notifications locales, programmées sur le téléphone (aucun serveur de push).
// L'identifiant de chaque rappel est conservé dans AsyncStorage, sous la clé rappel:<id de la tâche>,
// pour pouvoir l'annuler quand la tâche est terminée ou supprimée.

const CANAL = "rappels";
const UNE_HEURE = 60 * 60 * 1000;

// DIAGNOSTIC (temporaire) : logs des rappels, à retirer une fois le problème trouvé
function log(...args: unknown[]) {
  console.log("[rappels]", ...args);
}

async function logRappelsEnAttente() {
  const programmes = await Notifications.getAllScheduledNotificationsAsync();
  log(
    `${programmes.length} rappel(s) en attente :`,
    programmes.map((n) => ({ id: n.identifier, titre: n.content.title, declencheur: n.trigger })),
  );
}

// DIAGNOSTIC : réception d'une notification pendant que l'application est ouverte
Notifications.addNotificationReceivedListener((notification) => {
  log("notification reçue (application ouverte) :", notification.request.content.title);
});

function cle(tacheId: number) {
  return `rappel:${tacheId}`;
}

// Une notification qui arrive pendant que l'application est ouverte est quand même affichée
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    log("handler appelé pour :", notification.request.content.title);
    return {
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    };
  },
});

// Android : les notifications passent par un canal, que l'utilisateur peut régler (ou couper) dans les réglages.
// Il doit exister avant la demande de permission (Android 13+). À appeler au lancement de l'application.
// Canal utilisé par les rappels : undefined tant qu'il n'est pas créé (Android utilise alors son canal par défaut)
let canal: string | undefined;

export async function configurerNotifications() {
  log("permission au lancement :", await Notifications.getPermissionsAsync());
  await logRappelsEnAttente().catch((err: unknown) => log("lecture des rappels en attente impossible :", err));
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: "Rappels d'échéance",
      importance: AndroidImportance.HIGH,
    });
  } catch (err) {
    // Expo Go (Android) peut rejeter l'appel (NullPointerException côté natif) : l'application ne doit pas
    // planter pour autant. On vérifie ci-dessous si le canal a quand même été créé.
    console.warn("Création du canal de notifications « rappels » refusée :", err);
  }
  const existant = await Notifications.getNotificationChannelAsync(CANAL).catch(() => null);
  canal = existant ? CANAL : undefined;
  log("canal utilisé :", canal ?? "aucun (canal par défaut)");
  if (!canal) console.warn("Canal « rappels » indisponible : les rappels utiliseront le canal par défaut.");
}

// Demandée quand l'utilisateur choisit une échéance, c'est-à-dire quand un rappel devient utile
export async function demanderPermissionNotifications() {
  const reponse = await Notifications.requestPermissionsAsync();
  log("demande de permission :", reponse);
  const { granted, canAskAgain } = reponse;
  if (!granted) signalerRefus("Notifications refusées", "Aucun rappel ne sera envoyé avant l'échéance.", canAskAgain);
  return granted;
}

// Heure du rappel : 1 heure avant l'échéance, ou null s'il n'y a pas d'échéance ou que ce moment est passé
export function heureRappel(dateEcheance: Date | string | null) {
  if (!dateEcheance) return null;
  const rappel = new Date(new Date(dateEcheance).getTime() - UNE_HEURE);
  return rappel > new Date() ? rappel : null;
}

// Programme le rappel d'une tâche et renvoie son identifiant (null si aucun rappel n'a été programmé)
export async function planifierRappel(tache: Tache) {
  log(`planifierRappel tâche ${tache.id}, échéance reçue de l'API :`, tache.date_echeance);
  const rappel = heureRappel(tache.date_echeance);
  if (!rappel) {
    log("pas de rappel : pas d'échéance, ou échéance dans moins d'1 h");
    return null;
  }
  // Pas de nouvelle demande ici : sans permission (refusée au choix de l'échéance), pas de rappel
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) {
    log("pas de rappel : permission non accordée", permission);
    return null;
  }

  // Un seul rappel par tâche : l'éventuel précédent est remplacé
  await annulerRappel(tache.id);
  const identifiant = await Notifications.scheduleNotificationAsync({
    content: {
      title: `⏰ Rappel : ${tache.titre}`,
      body: tache.categorie ? `Échéance dans 1 heure · catégorie ${tache.categorie}` : "Échéance dans 1 heure",
      data: { tacheId: tache.id },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: rappel, channelId: canal },
  });
  await AsyncStorage.setItem(cle(tache.id), identifiant);
  log(`rappel programmé : id ${identifiant}, le ${rappel.toLocaleString("fr-FR")}, canal ${canal ?? "par défaut"}`);
  await logRappelsEnAttente();
  return identifiant;
}

// Annule le rappel d'une tâche, s'il y en a un (sans effet s'il a déjà été envoyé)
export async function annulerRappel(tacheId: number) {
  const identifiant = await AsyncStorage.getItem(cle(tacheId));
  if (!identifiant) return;
  log(`annulation du rappel ${identifiant} (tâche ${tacheId})`);
  await Notifications.cancelScheduledNotificationAsync(identifiant);
  await AsyncStorage.removeItem(cle(tacheId));
}
