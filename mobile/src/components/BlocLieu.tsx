import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { demanderPermissionPosition } from "@/services/permissions";
import { COULEURS } from "@/styles/couleurs";
import { distanceEnMetres, formaterDistance } from "@/utils/lieu";

type Props = { latitude: number; longitude: number; adresse: string | null };
type Position = { latitude: number; longitude: number };

async function lirePosition(): Promise<Position> {
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: coords.latitude, longitude: coords.longitude };
}

// Lieu d'une tâche : adresse, coordonnées et distance depuis la position actuelle de l'utilisateur
export default function BlocLieu({ latitude, longitude, adresse }: Props) {
  const [position, setPosition] = useState<Position | null>(null);
  const [localisation, setLocalisation] = useState(false);

  // Position déjà autorisée : la distance s'affiche dès l'ouverture, sans redemander la permission
  useEffect(() => {
    let actif = true;
    void Location.getForegroundPermissionsAsync()
      .then(({ granted }) => (granted ? lirePosition() : null))
      .then((nouvelle) => {
        if (actif && nouvelle) setPosition(nouvelle);
      })
      // Localisation désactivée : pas de distance, le bouton permet de réessayer
      .catch(() => undefined);
    return () => {
      actif = false;
    };
  }, []);

  async function utiliserPositionActuelle() {
    if (!(await demanderPermissionPosition())) return;

    setLocalisation(true);
    try {
      setPosition(await lirePosition());
    } catch {
      Alert.alert("Position indisponible", "Vérifiez que la localisation est activée sur le téléphone.");
    } finally {
      setLocalisation(false);
    }
  }

  const coordonnees = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
  const distance = position && formaterDistance(distanceEnMetres(position, { latitude, longitude }));

  return (
    <View style={styles.bloc}>
      <Text style={styles.titre}>📍 Lieu</Text>
      {adresse && <Text style={styles.texte}>{adresse}</Text>}
      <Text style={styles.details}>{distance ? `${coordonnees} · à ${distance} de vous` : coordonnees}</Text>

      <Pressable
        style={[styles.bouton, localisation && styles.boutonDesactive]}
        onPress={utiliserPositionActuelle}
        disabled={localisation}
      >
        {localisation ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.boutonTexte}>Utiliser ma position actuelle</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    gap: 4,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },
  titre: {
    fontWeight: "bold",
    color: COULEURS.texte,
  },
  texte: {
    color: COULEURS.texte,
  },
  details: {
    color: COULEURS.muted,
  },
  bouton: {
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: COULEURS.accent,
  },
  boutonDesactive: {
    opacity: 0.6,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
