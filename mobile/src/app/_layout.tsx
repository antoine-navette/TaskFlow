import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";

import { SessionProvider, useSession } from "@/hooks/useSession";
import { configurerNotifications } from "@/services/notifications";

// Expo Router entoure ce layout, et donc toute la navigation, de ce composant (React Error Boundary)
export { default as ErrorBoundary } from "@/components/ErrorBoundary";

// L'écran de démarrage reste affiché tant que la session n'a pas été relue : sans cela, l'écran de connexion
// apparaîtrait un instant au lancement, même pour un utilisateur déjà connecté
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SessionProvider>
      <Navigation />
    </SessionProvider>
  );
}

// Navigation conditionnelle : connecté, l'application (onglets) ; sinon, les écrans d'authentification.
// Quand la session change (connexion, déconnexion, token expiré), Expo Router bascule de lui-même sur le groupe
// devenu accessible et retire l'autre de l'historique : impossible de revenir en arrière sur un écran protégé.
function Navigation() {
  const { chargement, session } = useSession();

  useEffect(() => {
    void configurerNotifications();
  }, []);

  useEffect(() => {
    if (!chargement) SplashScreen.hide();
  }, [chargement]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
