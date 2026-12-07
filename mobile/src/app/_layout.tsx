import { Stack } from "expo-router";
import { useEffect } from "react";

import { useOuvertureNotification } from "@/hooks/useOuvertureNotification";
import { configurerNotifications } from "@/services/notifications";

export default function RootLayout() {
  useOuvertureNotification();

  useEffect(() => {
    void configurerNotifications();
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}
