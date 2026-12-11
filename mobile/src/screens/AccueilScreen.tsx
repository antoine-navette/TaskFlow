import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, View } from "react-native";

import { Chargement, Erreur } from "@/components/EtatChargement";
import TacheCard from "@/components/TacheCard";
import { useSecousse } from "@/hooks/useSecousse";
import { useTempsReel, type EvenementTache } from "@/hooks/useTempsReel";
import { getTaches, messageErreur, supprimerTache, type Tache } from "@/services/api";
import { annulerRappel } from "@/services/notifications";
import { COULEURS } from "@/styles/couleurs";

type Etat = { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; taches: Tache[] };

async function chargerTaches(): Promise<Etat> {
  const [taches, code] = await getTaches();
  if (code) return { statut: "erreur", message: messageErreur(code) };

  return { statut: "succes", taches };
}

// Applique un événement temps réel à la liste, sans doublon : la même tâche peut arriver deux fois
// (création faite sur ce téléphone : par l'événement, puis par le rechargement au retour sur l'accueil)
function appliquerEvenement(taches: Tache[], { type, tache }: EvenementTache): Tache[] {
  switch (type) {
    case "tache_creee":
      // Liste triée de la plus récente à la plus ancienne : la nouvelle tâche va en tête
      return taches.some((t) => t.id === tache.id) ? taches : [tache, ...taches];
    case "tache_modifiee":
      return taches.map((t) => (t.id === tache.id ? tache : t));
    case "tache_supprimee":
      return taches.filter((t) => t.id !== tache.id);
  }
}

export default function AccueilScreen() {
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [rafraichissement, setRafraichissement] = useState(false);
  const [bandeau, setBandeau] = useState(false);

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

  // Secouer le téléphone recharge la liste. useCallback garde la même fonction d'un rendu à l'autre :
  // sinon useSecousse se désabonnerait puis se réabonnerait à l'accéléromètre à chaque rendu.
  const rafraichirParSecousse = useCallback(async () => {
    const nouvelEtat = await chargerTaches();
    setEtat(nouvelEtat);
    if (nouvelEtat.statut === "succes") setBandeau(true);
  }, []);
  // Uniquement quand l'accueil est affiché (il reste monté sous le détail ou l'ajout)
  useSecousse(rafraichirParSecousse, 1.8, useIsFocused());

  // Temps réel : les changements faits ailleurs (autre téléphone, Swagger…) s'affichent sans recharger
  const recevoirEvenement = useCallback((evenement: EvenementTache) => {
    setEtat((precedent) =>
      precedent.statut === "succes"
        ? { statut: "succes", taches: appliquerEvenement(precedent.taches, evenement) }
        : precedent,
    );
    // Tâche terminée ou supprimée sur un autre appareil : le rappel programmé sur ce téléphone n'a plus lieu d'être
    if (evenement.type === "tache_supprimee" || evenement.tache.terminee) {
      void annulerRappel(evenement.tache.id).catch(() => undefined);
    }
  }, []);
  // Connexion revenue : les événements diffusés pendant la coupure sont perdus, la liste est rechargée
  const resynchroniser = useCallback(async () => {
    const nouvelEtat = await chargerTaches();
    if (nouvelEtat.statut === "succes") setEtat(nouvelEtat);
  }, []);
  useTempsReel(recevoirEvenement, resynchroniser);

  // Le bandeau « Liste rafraîchie » disparaît après 2 secondes (délai relancé à chaque secousse)
  useEffect(() => {
    if (!bandeau) return;
    const minuteur = setTimeout(() => setBandeau(false), 2000);
    return () => clearTimeout(minuteur);
  }, [bandeau, etat]);

  async function reessayer() {
    setEtat({ statut: "chargement" });
    setEtat(await chargerTaches());
  }

  async function rafraichir() {
    setRafraichissement(true);
    setEtat(await chargerTaches());
    setRafraichissement(false);
  }

  // Une suppression est définitive (la photo est effacée aussi) : elle est confirmée avant d'être envoyée
  function confirmerSuppression(tache: Tache) {
    Alert.alert("Supprimer la tâche", `« ${tache.titre} » sera définitivement supprimée.`, [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: () => void supprimer(tache.id) },
    ]);
  }

  async function supprimer(id: number) {
    const code = await supprimerTache(id);
    // Tâche supprimée (ou déjà absente) : son rappel ne doit plus sonner
    if (!code || code === "TACHE_INTROUVABLE") await annulerRappel(id).catch(() => undefined);
    if (code) Alert.alert("Suppression impossible", messageErreur(code));

    // Dans tous les cas, la liste reflète ensuite l'état réel de la base
    setEtat(await chargerTaches());
  }

  if (etat.statut === "chargement") return <Chargement />;
  if (etat.statut === "erreur") return <Erreur message={etat.message} onReessayer={reessayer} />;

  return (
    <View style={styles.ecran}>
      {bandeau && <Text style={styles.bandeau}>↻ Secousse détectée — liste rafraîchie</Text>}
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
            onPress={() =>
              router.push({
                pathname: "/[id]",
                params: { id: item.id, titre: item.titre },
              })
            }
            onSupprimer={() => confirmerSuppression(item)}
          />
        )}
        ListEmptyComponent={<Text style={styles.vide}>Aucune tâche pour le moment.</Text>}
      />
    </View>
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
  bandeau: {
    padding: 8,
    textAlign: "center",
    color: "#FFFFFF",
    backgroundColor: COULEURS.primaire,
  },
  vide: {
    textAlign: "center",
    color: COULEURS.muted,
  },
});
