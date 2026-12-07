import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text } from "react-native";

import BlocLieu from "@/components/BlocLieu";
import BlocPhoto from "@/components/BlocPhoto";
import { Chargement, Erreur } from "@/components/EtatChargement";
import { getTache, messageErreur, modifierTache, type Tache } from "@/services/api";
import { annulerRappel, planifierRappel } from "@/services/notifications";
import { COULEURS } from "@/styles/couleurs";
import { formaterDateHeure } from "@/utils/date";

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

    // Terminée : plus besoin de rappel. Remise à faire : le rappel est reprogrammé s'il est encore à venir
    const rappel = modifiee.terminee ? annulerRappel(modifiee.id) : planifierRappel(modifiee);
    await rappel.catch(() => null);
  }

  return (
    <>
      <Stack.Screen options={{ title: etat.statut === "succes" ? etat.tache.titre : (titre ?? "Détail") }} />
      {etat.statut === "chargement" && <Chargement />}
      {etat.statut === "erreur" && <Erreur message={etat.message} onReessayer={reessayer} />}
      {etat.statut === "succes" && (
        <ScrollView style={styles.ecran} contentContainerStyle={styles.contenu}>
          <Text style={styles.titre}>{etat.tache.titre}</Text>
          {etat.tache.description && <Text style={styles.texte}>{etat.tache.description}</Text>}
          <Text style={styles.texte}>Catégorie : {etat.tache.categorie ?? "aucune"}</Text>
          <Text style={styles.texte}>Créée le {new Date(etat.tache.date_creation).toLocaleDateString("fr-FR")}</Text>
          {etat.tache.date_echeance && (
            <Text style={styles.texte}>Échéance : {formaterDateHeure(etat.tache.date_echeance)}</Text>
          )}
          <Text style={{ color: etat.tache.terminee ? "#3BA55C" : COULEURS.muted }}>
            {etat.tache.terminee ? "✓ Terminée" : "○ À faire"}
          </Text>
          <BlocPhoto
            tacheId={etat.tache.id}
            photoUrl={etat.tache.photo_url}
            onEnvoyee={(tache) => setEtat({ statut: "succes", tache })}
          />
          {etat.tache.latitude !== null && etat.tache.longitude !== null && (
            <BlocLieu latitude={etat.tache.latitude} longitude={etat.tache.longitude} adresse={etat.tache.adresse} />
          )}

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
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: COULEURS.fond,
  },
  contenu: {
    gap: 12,
    padding: 16,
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
