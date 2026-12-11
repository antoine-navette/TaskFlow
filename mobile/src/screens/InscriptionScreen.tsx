import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
} from "react-native";

import { useSession } from "@/hooks/useSession";
import { inscription, messageErreur } from "@/services/api";
import { styles } from "@/styles/formulaireAuth";

// Mêmes règles que l'API (api/src/schemas/auth.schema.ts), vérifiées avant l'envoi pour un message plus précis
const LONGUEUR_MIN_MOT_DE_PASSE = 8;

function verifier(nom: string, email: string, motDePasse: string, confirmation: string) {
  if (!nom.trim()) return "Le nom est obligatoire.";
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "L'email n'est pas valide.";
  if (motDePasse.length < LONGUEUR_MIN_MOT_DE_PASSE) {
    return `Le mot de passe doit faire au moins ${LONGUEUR_MIN_MOT_DE_PASSE} caractères.`;
  }
  if (motDePasse !== confirmation) return "Les deux mots de passe ne correspondent pas.";
  return null;
}

export default function InscriptionScreen() {
  const { connecter } = useSession();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  async function sInscrire() {
    const probleme = verifier(nom, email, motDePasse, confirmation);
    if (probleme) {
      setErreur(probleme);
      return;
    }

    setEnvoi(true);
    setErreur(null);
    const [session, code] = await inscription(nom.trim(), email.trim(), motDePasse);
    if (code) {
      setEnvoi(false);
      setErreur(messageErreur(code));
      return;
    }

    // L'API renvoie directement un token : le nouveau compte est connecté sans repasser par la connexion
    await connecter(session);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.ecranDefilant} keyboardShouldPersistTaps="handled">
        <TextInput
          style={styles.champ}
          placeholder="Nom"
          value={nom}
          onChangeText={setNom}
          autoComplete="name"
          textContentType="name"
        />
        <TextInput
          style={styles.champ}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextInput
          style={styles.champ}
          placeholder={`Mot de passe (${LONGUEUR_MIN_MOT_DE_PASSE} caractères minimum)`}
          value={motDePasse}
          onChangeText={setMotDePasse}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextInput
          style={styles.champ}
          placeholder="Confirmer le mot de passe"
          value={confirmation}
          onChangeText={setConfirmation}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={sInscrire}
        />
        {erreur && <Text style={styles.erreur}>{erreur}</Text>}

        <Pressable style={[styles.bouton, envoi && styles.boutonDesactive]} onPress={sInscrire} disabled={envoi}>
          {envoi ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.boutonTexte}>Créer mon compte</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
