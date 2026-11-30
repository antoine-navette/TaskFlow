import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Chargement, Erreur } from "@/components/EtatChargement";
import { getTaches, messageErreur, type Tache } from "@/services/api";
import { COULEURS } from "@/styles/couleurs";

// En attendant l'authentification (TP6) : le profil est celui du premier utilisateur de la base,
// à qui l'API attribue aussi les tâches créées
const UTILISATEUR_ID = 1;
const PRENOM = "Antoine";
const NOM = "Navette";

type Etat = { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; taches: Tache[] };

async function chargerTaches(): Promise<Etat> {
  const [taches, code] = await getTaches();
  if (code) return { statut: "erreur", message: messageErreur(code) };

  return { statut: "succes", taches: taches.filter((tache) => tache.utilisateur_id === UTILISATEUR_ID) };
}

export default function ProfilScreen() {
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

  if (etat.statut === "chargement") return <Chargement />;
  if (etat.statut === "erreur") return <Erreur message={etat.message} onReessayer={reessayer} />;

  const terminees = etat.taches.filter((tache) => tache.terminee).length;

  return (
    <View style={styles.ecran}>
      <View style={styles.avatar}>
        <Text style={styles.initiales}>
          {PRENOM[0]}
          {NOM[0]}
        </Text>
      </View>
      <Text style={styles.nom}>
        {PRENOM} {NOM}
      </Text>
      <Text style={styles.stats}>
        {terminees} tâches terminées sur {etat.taches.length}
      </Text>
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
});
