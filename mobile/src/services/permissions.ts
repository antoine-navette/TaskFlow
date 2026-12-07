import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Alert, Linking } from "react-native";

// Les permissions sont demandées au moment où l'utilisateur en a besoin (appui sur un bouton), jamais au lancement.
// Chaque fonction renvoie true si on peut continuer. En cas de refus, on explique ce qui ne sera pas possible
// et l'écran continue de fonctionner sans (mode dégradé) : le lieu et la photo sont facultatifs.

export function signalerRefus(titre: string, consequence: string, canAskAgain: boolean) {
  if (canAskAgain) {
    Alert.alert(titre, `${consequence} Vous pourrez réessayer plus tard.`);
    return;
  }
  // Refus définitif : le système n'affichera plus la demande, seuls les réglages permettent de changer d'avis
  Alert.alert(titre, `${consequence} Pour changer d'avis, autorisez l'accès dans les réglages.`, [
    { text: "Annuler", style: "cancel" },
    { text: "Ouvrir les réglages", onPress: () => void Linking.openSettings() },
  ]);
}

export async function demanderPermissionPosition() {
  const { granted, canAskAgain } = await Location.requestForegroundPermissionsAsync();
  if (!granted) signalerRefus("Position refusée", "La tâche sera enregistrée sans lieu.", canAskAgain);
  return granted;
}

// Seule la caméra demande une permission : la galerie s'ouvre dans un sélecteur du système, sans accès à toutes les photos
export async function demanderPermissionCamera() {
  const { granted, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted)
    signalerRefus("Appareil photo refusé", "Vous pouvez toujours choisir une photo dans la galerie.", canAskAgain);
  return granted;
}
