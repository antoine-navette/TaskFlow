import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { COULEURS } from "@/styles/couleurs";

// États communs aux écrans qui chargent des données depuis l'API : chargement et erreur (le succès est propre à chaque écran)

export function Chargement() {
  return (
    <View style={styles.centre}>
      <ActivityIndicator size="large" color={COULEURS.primaire} />
    </View>
  );
}

type ErreurProps = {
  message: string;
  onReessayer: () => void;
};

export function Erreur({ message, onReessayer }: ErreurProps) {
  return (
    <View style={styles.centre}>
      <Text style={styles.message}>{message}</Text>
      <Pressable style={styles.bouton} onPress={onReessayer}>
        <Text style={styles.boutonTexte}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 16,
    backgroundColor: COULEURS.fond,
  },
  message: {
    textAlign: "center",
    color: "#D64545",
  },
  bouton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: COULEURS.primaire,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
