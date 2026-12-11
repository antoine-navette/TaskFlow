import { Link } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput } from "react-native";

import { useSession } from "@/hooks/useSession";
import { connexion, messageErreur } from "@/services/api";
import { styles } from "@/styles/formulaireAuth";

export default function ConnexionScreen() {
  const { connecter, sessionExpiree } = useSession();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  // Arrivée ici après l'expiration du token : on l'explique plutôt que de renvoyer sans un mot vers la connexion
  const [erreur, setErreur] = useState<string | null>(sessionExpiree ? messageErreur("NON_AUTHENTIFIE") : null);
  const [envoi, setEnvoi] = useState(false);

  async function seConnecter() {
    if (!email.trim() || !motDePasse) {
      setErreur("Saisissez votre email et votre mot de passe.");
      return;
    }

    setEnvoi(true);
    setErreur(null);
    const [session, code] = await connexion(email.trim(), motDePasse);
    if (code) {
      setEnvoi(false);
      setErreur(messageErreur(code));
      return;
    }

    // La navigation conditionnelle du layout racine affiche alors l'application
    await connecter(session);
  }

  return (
    <KeyboardAvoidingView style={styles.ecran} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Text style={styles.titre}>TaskFlow</Text>
      <Text style={styles.sousTitre}>Connectez-vous pour retrouver vos tâches</Text>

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
        placeholder="Mot de passe"
        value={motDePasse}
        onChangeText={setMotDePasse}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={seConnecter}
      />
      {erreur && <Text style={styles.erreur}>{erreur}</Text>}

      <Pressable style={[styles.bouton, envoi && styles.boutonDesactive]} onPress={seConnecter} disabled={envoi}>
        {envoi ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.boutonTexte}>Se connecter</Text>}
      </Pressable>

      <Link href="/inscription" style={styles.lien}>
        Pas encore de compte ? <Text style={styles.lienFort}>Créer un compte</Text>
      </Link>
    </KeyboardAvoidingView>
  );
}
