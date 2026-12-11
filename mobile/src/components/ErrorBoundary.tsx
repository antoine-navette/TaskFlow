import type { ErrorBoundaryProps } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { COULEURS } from "@/styles/couleurs";

// Affiché à la place de l'application quand un composant plante pendant son rendu (erreur imprévue) :
// sans lui, l'application se fermerait. Exporté par le layout racine, il englobe toute la navigation.
// Les erreurs prévues (API injoignable, tâche introuvable…) restent gérées par chaque écran.
export default function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.ecran}>
      <Text style={styles.titre}>Une erreur inattendue s&apos;est produite</Text>
      <Text style={styles.texte}>Réessayez. Si le problème persiste, fermez puis relancez l&apos;application.</Text>
      {/* Le détail technique n'est utile qu'au développeur */}
      {__DEV__ && <Text style={styles.detail}>{error.message}</Text>}
      <Pressable style={styles.bouton} onPress={() => void retry()}>
        <Text style={styles.boutonTexte}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    padding: 24,
    backgroundColor: COULEURS.fond,
  },
  titre: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    color: COULEURS.texte,
  },
  texte: {
    textAlign: "center",
    color: COULEURS.muted,
  },
  detail: {
    textAlign: "center",
    color: "#D64545",
  },
  bouton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: COULEURS.primaire,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
