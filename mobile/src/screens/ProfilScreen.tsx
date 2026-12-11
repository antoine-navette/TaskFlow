import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { Chargement, Erreur } from "@/components/EtatChargement";
import { useSession } from "@/hooks/useSession";
import { getTaches, messageErreur, type Tache } from "@/services/api";
import { COULEURS } from "@/styles/couleurs";

type Etat = { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; taches: Tache[] };

async function chargerTaches(): Promise<Etat> {
  const [taches, code] = await getTaches();
  if (code) return { statut: "erreur", message: messageErreur(code) };

  // L'API ne renvoie que les tâches de l'utilisateur connecté
  return { statut: "succes", taches };
}

// Initiales du nom : « Antoine Navette » → « AN », « Léa » → « L »
function initiales(nom: string) {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase())
    .join("");
}

export default function ProfilScreen() {
  const { session, deconnecter } = useSession();
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });

  // Statistiques à jour à chaque passage sur l'onglet
  useFocusEffect(
    useCallback(() => {
      let actif = true;
      void chargerTaches().then((nouvelEtat) => {
        if (actif) setEtat(nouvelEtat);
      });
      return () => {
        actif = false;
      };
    }, []),
  );

  async function reessayer() {
    setEtat({ statut: "chargement" });
    setEtat(await chargerTaches());
  }

  function confirmerDeconnexion() {
    Alert.alert("Déconnexion", "Voulez-vous vraiment vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      // La navigation conditionnelle renvoie alors vers l'écran de connexion
      { text: "Se déconnecter", style: "destructive", onPress: () => void deconnecter() },
    ]);
  }

  if (etat.statut === "chargement") return <Chargement />;
  if (etat.statut === "erreur") return <Erreur message={etat.message} onReessayer={reessayer} />;

  const terminees = etat.taches.filter((tache) => tache.terminee).length;

  return (
    <View style={styles.ecran}>
      <View style={styles.avatar}>
        <Text style={styles.initiales}>{initiales(session?.utilisateur.nom ?? "")}</Text>
      </View>
      <Text style={styles.nom}>{session?.utilisateur.nom}</Text>
      <Text style={styles.stats}>{session?.utilisateur.email}</Text>
      <Text style={styles.stats}>
        {terminees} tâches terminées sur {etat.taches.length}
      </Text>

      <Pressable style={styles.deconnexion} onPress={confirmerDeconnexion}>
        <Text style={styles.deconnexionTexte}>Se déconnecter</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingTop: 32,
    backgroundColor: COULEURS.fond,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: COULEURS.accent,
  },
  initiales: {
    fontSize: 24,
    fontWeight: "bold",
    color: COULEURS.primaire,
  },
  nom: {
    fontWeight: "bold",
    color: COULEURS.texte,
  },
  stats: {
    color: COULEURS.muted,
  },
  deconnexion: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: "#D64545",
    borderRadius: 8,
  },
  deconnexionTexte: {
    color: "#D64545",
    fontWeight: "bold",
  },
});
