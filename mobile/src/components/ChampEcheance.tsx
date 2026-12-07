import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { COULEURS } from "@/styles/couleurs";
import { formaterDateHeure } from "@/utils/date";

type Props = { valeur: Date | null; onChange: (date: Date | null) => void };

// Proposition par défaut : dans 2 heures, à l'heure pile (le rappel, 1 h avant, tombe donc dans le futur)
function echeanceParDefaut() {
  const date = new Date(Date.now() + 2 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return date;
}

// Champ « échéance » (date et heure), facultatif.
// Android n'a pas de sélecteur date + heure : on enchaîne deux dialogues, la date puis l'heure.
// iOS affiche un sélecteur compact (date et heure) directement dans le formulaire.
export default function ChampEcheance({ valeur, onChange }: Props) {
  const [etape, setEtape] = useState<"date" | "heure" | null>(null);
  const [brouillon, setBrouillon] = useState(echeanceParDefaut);

  function choisir() {
    if (Platform.OS === "ios") {
      onChange(valeur ?? echeanceParDefaut());
      return;
    }
    setBrouillon(valeur ?? echeanceParDefaut());
    setEtape("date");
  }

  return (
    <View style={styles.ligne}>
      {Platform.OS === "ios" && valeur ? (
        <View style={styles.ios}>
          <Text style={styles.texte}>📅 Échéance</Text>
          <DateTimePicker
            value={valeur}
            mode="datetime"
            display="compact"
            locale="fr_FR"
            minimumDate={new Date()}
            onValueChange={(_, date) => onChange(date)}
          />
        </View>
      ) : (
        <Pressable style={styles.champ} onPress={choisir}>
          <Text style={valeur ? styles.texte : styles.placeholder}>
            📅 {valeur ? `Échéance : ${formaterDateHeure(valeur)}` : "Échéance (facultative)"}
          </Text>
        </Pressable>
      )}
      {valeur && (
        <Pressable onPress={() => onChange(null)}>
          <Text style={styles.retirer}>Retirer</Text>
        </Pressable>
      )}

      {etape === "date" && (
        <DateTimePicker
          value={brouillon}
          mode="date"
          minimumDate={new Date()}
          onValueChange={(_, date) => {
            setBrouillon(date);
            setEtape("heure");
          }}
          onDismiss={() => setEtape(null)}
        />
      )}
      {etape === "heure" && (
        <DateTimePicker
          value={brouillon}
          mode="time"
          is24Hour
          onValueChange={(_, date) => {
            setEtape(null);
            onChange(date);
          }}
          onDismiss={() => setEtape(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  champ: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    borderColor: COULEURS.muted,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },
  ios: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  texte: {
    color: COULEURS.texte,
  },
  placeholder: {
    color: COULEURS.muted,
  },
  retirer: {
    color: COULEURS.muted,
  },
});
