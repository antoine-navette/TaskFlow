import { Accelerometer } from "expo-sensors";
import { useEffect, useRef } from "react";

const INTERVALLE = 50; // ms entre deux mesures (20 par seconde)
const ANTI_REBOND = 1000; // ms : une secousse dure plusieurs mesures, elle ne doit déclencher qu'une fois

// Appelle onSecousse quand le téléphone est secoué : la norme de l'accélération dépasse le seuil (en g).
// Au repos, l'accéléromètre mesure la seule pesanteur, soit une norme d'environ 1 g quelle que soit l'orientation.
// actif = false coupe l'écoute (écran masqué), pour ne pas solliciter le capteur inutilement.
export function useSecousse(onSecousse: () => void, seuil = 1.8, actif = true) {
  const derniere = useRef(0);

  useEffect(() => {
    if (!actif) return;

    Accelerometer.setUpdateInterval(INTERVALLE);
    const abonnement = Accelerometer.addListener(({ x, y, z }) => {
      const norme = Math.sqrt(x * x + y * y + z * z);
      if (norme > seuil && Date.now() - derniere.current > ANTI_REBOND) {
        derniere.current = Date.now();
        onSecousse();
      }
    });
    // Désabonnement au démontage (ou quand une dépendance change) : sinon le capteur continuerait de tourner
    return () => abonnement.remove();
  }, [onSecousse, seuil, actif]);
}
