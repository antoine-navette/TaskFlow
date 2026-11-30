import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Chargement, Erreur } from "@/components/EtatChargement";
import { creerTache, getCategories, messageErreur, type Categorie } from "@/services/api";
import { COULEURS } from "@/styles/couleurs";

type Etat =
  { statut: "chargement" } | { statut: "erreur"; message: string } | { statut: "succes"; categories: Categorie[] };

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

  async function ajouter() {
    // Même règle que l'API, vérifiée avant l'envoi pour éviter un aller-retour
    if (!titre.trim()) {
      Alert.alert("Titre manquant", "Le titre est obligatoire.");
      return;
    }

    setEnvoi(true);
    const [, code] = await creerTache({
      titre: titre.trim(),
      description: description.trim() || null,
      categorie_id: categorieId,
    });
    setEnvoi(false);

    if (code) {
      Alert.alert("Ajout impossible", messageErreur(code));
      return;
    }

    // L'accueil recharge la liste en reprenant le focus
    router.back();
  }

  if (etat.statut === "chargement") return <Chargement />;
  if (etat.statut === "erreur") return <Erreur message={etat.message} onReessayer={reessayer} />;

  return (
    <View style={styles.ecran}>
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

      <Pressable style={[styles.bouton, envoi && styles.boutonDesactive]} onPress={ajouter} disabled={envoi}>
        {envoi ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.boutonTexte}>Ajouter la tâche</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    gap: 12,
    padding: 16,
    backgroundColor: COULEURS.fond,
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
  boutonDesactive: {
    opacity: 0.6,
  },
  boutonTexte: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
