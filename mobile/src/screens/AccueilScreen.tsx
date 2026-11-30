import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, FlatList, StyleSheet, Text } from "react-native";

import { Chargement, Erreur } from "@/components/EtatChargement";
import TacheCard from "@/components/TacheCard";
import { getTaches, messageErreur, supprimerTache, type Tache } from "@/services/api";
import { COULEURS } from "@/styles/couleurs";

type Etat = { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; taches: Tache[] };

async function chargerTaches(): Promise<Etat> {
  const [taches, code] = await getTaches();
  if (code) return { statut: "erreur", message: messageErreur(code) };

  return { statut: "succes", taches };
}

export default function AccueilScreen() {
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [rafraichissement, setRafraichissement] = useState(false);

  // Rechargée à chaque retour sur l'écran (après un ajout, une modification dans le détail…).
  // La liste déjà affichée reste visible pendant le rechargement : l'indicateur ne s'affiche qu'au premier chargement.
  useFocusEffect(
    useCallback(() => {
      let actif = true;
      void chargerTaches().then((nouvelEtat) => {
        // Réponse ignorée si l'écran a perdu le focus entre-temps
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

  async function rafraichir() {
    setRafraichissement(true);
    setEtat(await chargerTaches());
    setRafraichissement(false);
  }

  async function supprimer(id: number) {
    const code = await supprimerTache(id);
    if (code) Alert.alert("Suppression impossible", messageErreur(code));

    // Dans tous les cas, la liste reflète ensuite l'état réel de la base
    setEtat(await chargerTaches());
  }

  if (etat.statut === "chargement") return <Chargement />;
  if (etat.statut === "erreur") return <Erreur message={etat.message} onReessayer={reessayer} />;

  return (
    <FlatList
      style={styles.ecran}
      contentContainerStyle={styles.liste}
      data={etat.taches}
      keyExtractor={(tache) => String(tache.id)}
      refreshing={rafraichissement}
      onRefresh={rafraichir}
      renderItem={({ item }) => (
        <TacheCard
          titre={item.titre}
          categorie={item.categorie}
          terminee={item.terminee}
          onPress={() => router.push({ pathname: "/[id]", params: { id: item.id, titre: item.titre } })}
          onSupprimer={() => supprimer(item.id)}
        />
      )}
      ListEmptyComponent={<Text style={styles.vide}>Aucune tâche pour le moment.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: COULEURS.fond,
  },
  liste: {
    flexDirection: "column",
    gap: 12,
    padding: 16,
  },
  vide: {
    textAlign: "center",
    color: COULEURS.muted,
  },
});
