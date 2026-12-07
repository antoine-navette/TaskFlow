import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { API_URL, envoyerPhoto, messageErreur, type Tache } from "@/services/api";
import { demanderPermissionCamera } from "@/services/permissions";
import { COULEURS } from "@/styles/couleurs";
import { compresserPhoto } from "@/utils/photo";

type Props = { tacheId: number; photoUrl: string | null; onEnvoyee: (tache: Tache) => void };

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7 };

// Photo d'une tâche : affichage, puis prise (caméra) ou choix (galerie), compression et envoi à l'API
export default function BlocPhoto({ tacheId, photoUrl, onEnvoyee }: Props) {
  const [envoi, setEnvoi] = useState(false);
  const [envoyee, setEnvoyee] = useState(false);

  async function joindrePhoto(source: "camera" | "galerie") {
    if (source === "camera" && !(await demanderPermissionCamera())) return;

    const resultat =
      source === "camera"
        ? await ImagePicker.launchCameraAsync(OPTIONS)
        : await ImagePicker.launchImageLibraryAsync(OPTIONS);
    // L'utilisateur a fermé l'appareil photo ou la galerie sans choisir : rien à faire
    if (resultat.canceled) return;

    setEnvoi(true);
    setEnvoyee(false);
    try {
      const photo = await compresserPhoto(resultat.assets[0]);
      const [tache, code] = await envoyerPhoto(tacheId, photo.uri);
      if (code) {
        Alert.alert("Envoi impossible", messageErreur(code));
        return;
      }
      setEnvoyee(true);
      onEnvoyee(tache);
    } catch {
      Alert.alert("Photo illisible", "Impossible de préparer cette image, essayez-en une autre.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <View style={styles.bloc}>
      {photoUrl && <Image style={styles.photo} source={{ uri: `${API_URL}${photoUrl}` }} contentFit="cover" />}

      <View style={styles.boutons}>
        <Pressable
          style={[styles.bouton, styles.prendre, envoi && styles.boutonDesactive]}
          onPress={() => joindrePhoto("camera")}
          disabled={envoi}
        >
          <Text style={styles.boutonTexte}>📷 Prendre</Text>
        </Pressable>
        <Pressable
          style={[styles.bouton, styles.galerie, envoi && styles.boutonDesactive]}
          onPress={() => joindrePhoto("galerie")}
          disabled={envoi}
        >
          <Text style={styles.boutonTexte}>🖼 Galerie</Text>
        </Pressable>
      </View>

      {envoi && <ActivityIndicator color={COULEURS.primaire} />}
      {envoyee && <Text style={styles.succes}>✓ Photo envoyée au serveur</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    gap: 8,
  },
  photo: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 8,
  },
  boutons: {
    flexDirection: "row",
    gap: 8,
  },
  bouton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  prendre: {
    backgroundColor: COULEURS.primaire,
  },
  galerie: {
    backgroundColor: COULEURS.accent,
  },
  boutonDesactive: {
    opacity: 0.6,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  succes: {
    color: "#3BA55C",
  },
});
