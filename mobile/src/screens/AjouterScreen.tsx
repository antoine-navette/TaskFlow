import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import ChampEcheance from "@/components/ChampEcheance";
import { Chargement, Erreur } from "@/components/EtatChargement";
import { creerTache, getCategories, messageErreur, type Categorie } from "@/services/api";
import { demanderPermissionNotifications, heureRappel, planifierRappel } from "@/services/notifications";
import { demanderPermissionPosition } from "@/services/permissions";
import { COULEURS } from "@/styles/couleurs";
import { formaterAdresse } from "@/utils/lieu";

type Etat =
  { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; categories: Categorie[] };

type Lieu = { latitude: number; longitude: number; adresse: string };

// Les catégories proposées sont celles de la base
async function chargerCategories(): Promise<Etat> {
  const [categories, code] = await getCategories();
  if (code) return { statut: "erreur", message: messageErreur(code) };

  return { statut: "succes", categories };
}

export default function AjouterScreen() {
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [categorieId, setCategorieId] = useState<number | null>(null);
  const [echeance, setEcheance] = useState<Date | null>(null);
  const [lieu, setLieu] = useState<Lieu | null>(null);
  const [localisation, setLocalisation] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    let actif = true;
    void chargerCategories().then((nouvelEtat) => {
      if (actif) setEtat(nouvelEtat);
    });
    return () => {
      actif = false;
    };
  }, []);

  async function reessayer() {
    setEtat({ statut: "chargement" });
    setEtat(await chargerCategories());
  }

  async function utiliserPositionActuelle() {
    // Refus : demanderPermissionPosition a déjà prévenu l'utilisateur, on continue sans lieu
    if (!(await demanderPermissionPosition())) return;

    setLocalisation(true);
    try {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = position.coords;
      // Le géocodage inverse peut échouer (pas de réseau…) : le lieu reste valable avec ses seules coordonnées
      const [adresse] = await Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []);
      setLieu({ latitude, longitude, adresse: adresse ? formaterAdresse(adresse) : "" });
    } catch {
      // Localisation désactivée dans les réglages du téléphone, ou position introuvable
      Alert.alert("Position indisponible", "Vérifiez que la localisation est activée sur le téléphone.");
    } finally {
      setLocalisation(false);
    }
  }

  async function choisirEcheance(date: Date | null) {
    const premiere = echeance === null;
    setEcheance(date);
    // La permission est demandée quand le rappel devient utile ; refusée, l'échéance est gardée, sans rappel
    if (date && premiere) await demanderPermissionNotifications();
  }

  async function ajouter() {
    // Même règle que l'API, vérifiée avant l'envoi pour éviter un aller-retour
    if (!titre.trim()) {
      Alert.alert("Titre manquant", "Le titre est obligatoire.");
      return;
    }

    setEnvoi(true);
    const [tache, code] = await creerTache({
      titre: titre.trim(),
      description: description.trim() || null,
      categorie_id: categorieId,
      latitude: lieu?.latitude ?? null,
      longitude: lieu?.longitude ?? null,
      adresse: lieu?.adresse || null,
      date_echeance: echeance?.toISOString() ?? null,
    });

    if (code) {
      setEnvoi(false);
      Alert.alert("Ajout impossible", messageErreur(code));
      return;
    }

    // La tâche est enregistrée : un échec de programmation du rappel ne doit pas bloquer le retour à la liste
    await planifierRappel(tache).catch((err: unknown) => console.warn("Rappel non programmé :", err));
    setEnvoi(false);

    // L'accueil recharge la liste en reprenant le focus
    router.back();
  }

  if (etat.statut === "chargement") return <Chargement />;
  if (etat.statut === "erreur") return <Erreur message={etat.message} onReessayer={reessayer} />;

  return (
    <ScrollView style={styles.ecran} contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
      <TextInput style={styles.champ} placeholder="Titre de la tâche" value={titre} onChangeText={setTitre} />
      <TextInput
        style={[styles.champ, styles.description]}
        placeholder="Description (facultative)"
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.label}>Catégorie</Text>
      <View style={styles.categories}>
        {etat.categories.map((categorie) => {
          const choisie = categorie.id === categorieId;
          return (
            <Pressable
              key={categorie.id}
              style={[
                styles.categorie,
                { borderColor: categorie.couleur },
                choisie && { backgroundColor: categorie.couleur },
              ]}
              // Un second appui désélectionne : la catégorie est facultative
              onPress={() => setCategorieId(choisie ? null : categorie.id)}
            >
              <Text style={styles.categorieTexte}>{categorie.nom}</Text>
            </Pressable>
          );
        })}
      </View>

      <ChampEcheance valeur={echeance} onChange={choisirEcheance} />
      {echeance && (
        <Text style={styles.info}>
          {heureRappel(echeance) ? "Rappel 1 h avant l'échéance" : "Échéance dans moins d'1 h : pas de rappel"}
        </Text>
      )}

      <Pressable
        style={[styles.boutonLieu, localisation && styles.boutonDesactive]}
        onPress={utiliserPositionActuelle}
        disabled={localisation}
      >
        {localisation ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.boutonTexte}>📍 Lieu actuel</Text>}
      </Pressable>
      {lieu && (
        <View style={styles.lieu}>
          <Text style={styles.lieuTexte}>
            ✓ Lieu : {lieu.adresse || `${lieu.latitude.toFixed(4)}, ${lieu.longitude.toFixed(4)}`}
          </Text>
          <Pressable onPress={() => setLieu(null)}>
            <Text style={styles.retirer}>Retirer</Text>
          </Pressable>
        </View>
      )}

      <Pressable style={[styles.bouton, envoi && styles.boutonDesactive]} onPress={ajouter} disabled={envoi}>
        {envoi ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.boutonTexte}>Ajouter la tâche</Text>}
      </Pressable>
    </ScrollView>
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
  champ: {
    padding: 10,
    borderWidth: 1,
    borderColor: COULEURS.muted,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    color: COULEURS.texte,
  },
  description: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  label: {
    fontWeight: "bold",
    color: COULEURS.texte,
  },
  categories: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categorie: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderRadius: 999,
  },
  categorieTexte: {
    color: COULEURS.texte,
  },
  bouton: {
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: COULEURS.primaire,
  },
  boutonLieu: {
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: COULEURS.accent,
  },
  lieu: {
    flexDirection: "row",
    gap: 8,
  },
  lieuTexte: {
    flex: 1,
    color: "#3BA55C",
  },
  info: {
    color: COULEURS.muted,
  },
  retirer: {
    color: COULEURS.muted,
  },
  boutonDesactive: {
    opacity: 0.6,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
