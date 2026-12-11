import { StyleSheet } from "react-native";

import { COULEURS } from "@/styles/couleurs";

// Styles communs aux écrans Connexion et Inscription
export const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: COULEURS.fond,
  },
  // Variante pour un ScrollView (contentContainerStyle) : grandit avec son contenu au lieu de le contraindre
  ecranDefilant: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: COULEURS.fond,
  },
  titre: {
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "center",
    color: COULEURS.primaire,
  },
  sousTitre: {
    textAlign: "center",
    marginBottom: 12,
    color: COULEURS.muted,
  },
  champ: {
    padding: 12,
    borderWidth: 1,
    borderColor: COULEURS.muted,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    color: COULEURS.texte,
  },
  erreur: {
    color: "#D64545",
  },
  bouton: {
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: COULEURS.primaire,
  },
  boutonDesactive: {
    opacity: 0.6,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  lien: {
    marginTop: 8,
    textAlign: "center",
    color: COULEURS.muted,
  },
  lienFort: {
    fontWeight: "bold",
    color: COULEURS.primaire,
  },
});
