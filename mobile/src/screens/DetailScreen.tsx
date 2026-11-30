import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { Chargement, Erreur } from "@/components/EtatChargement";
import { getTache, messageErreur, modifierTache, type Tache } from "@/services/api";
import { COULEURS } from "@/styles/couleurs";

type Etat = { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; tache: Tache };

async function chargerTache(id: number): Promise<Etat> {
  const [tache, code] = await getTache(id);
  if (code) return { statut: "erreur", message: messageErreur(code) };

  return { statut: "succes", tache };
}

export default function DetailScreen() {
  // Le titre est passé par l'accueil pour afficher l'en-tête sans attendre l'API
  const { id, titre } = useLocalSearchParams<{ id: string; titre: string }>();
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    let actif = true;
    void chargerTache(Number(id)).then((nouvelEtat) => {
      // Réponse ignorée si l'écran a été quitté entre-temps
      if (actif) setEtat(nouvelEtat);
    });
    return () => {
      actif = false;
    };
  }, [id]);

  async function reessayer() {
    setEtat({ statut: "chargement" });
    setEtat(await chargerTache(Number(id)));
  }

  async function basculer(tache: Tache) {
    setEnvoi(true);
    const [modifiee, code] = await modifierTache(tache.id, { terminee: !tache.terminee });
    setEnvoi(false);

    if (code) {
      Alert.alert("Modification impossible", messageErreur(code));
      return;
    }

    // L'API renvoie la tâche telle qu'enregistrée : c'est elle qu'on affiche
    setEtat({ statut: "succes", tache: modifiee });
  }

  return (
    <>
      <Stack.Screen options={{ title: etat.statut === "succes" ? etat.tache.titre : titre }} />
      {etat.statut === "chargement" && <Chargement />}
      {etat.statut === "erreur" && <Erreur message={etat.message} onReessayer={reessayer} />}
      {etat.statut === "succes" && (
        <View style={styles.ecran}>
          <Text style={styles.titre}>{etat.tache.titre}</Text>
          {etat.tache.description && <Text style={styles.texte}>{etat.tache.description}</Text>}
          <Text style={styles.texte}>Catégorie : {etat.tache.categorie ?? "aucune"}</Text>
          <Text style={styles.texte}>Créée le {new Date(etat.tache.date_creation).toLocaleDateString("fr-FR")}</Text>
          <Text style={{ color: etat.tache.terminee ? "#3BA55C" : COULEURS.muted }}>
            {etat.tache.terminee ? "✓ Terminée" : "○ À faire"}
          </Text>

          <Pressable
            style={[styles.bouton, envoi && styles.boutonDesactive]}
            onPress={() => basculer(etat.tache)}
            disabled={envoi}
          >
            {envoi ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.boutonTexte}>{etat.tache.terminee ? "Marquer à faire" : "Marquer terminée"}</Text>
            )}
          </Pressable>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.retour}>Retour</Text>
          </Pressable>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    gap: 12,
    padding: 16,
    backgroundColor: COULEURS.fond,
  },
  titre: {
    fontSize: 22,
    fontWeight: "bold",
    color: COULEURS.texte,
  },
  texte: {
    color: COULEURS.texte,
  },
  bouton: {
    padding: 12,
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
  retour: {
    textAlign: "center",
    color: COULEURS.muted,
  },
});
