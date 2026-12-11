import { Stack } from "expo-router";

import { COULEURS } from "@/styles/couleurs";

// Équivalent de l'AuthNavigator de l'énoncé : les écrans accessibles sans être connecté
export const unstable_settings = {
  initialRouteName: "connexion",
};

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: COULEURS.primaire, contentStyle: { backgroundColor: COULEURS.fond } }}>
      <Stack.Screen name="connexion" options={{ headerShown: false }} />
      <Stack.Screen name="inscription" options={{ title: "Inscription", headerBackTitle: "Retour" }} />
    </Stack>
  );
}
