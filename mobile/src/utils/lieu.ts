import type * as Location from "expo-location";

type Coordonnees = { latitude: number; longitude: number };

const RAYON_TERRE = 6_371_000; // en mètres

function versRadians(degres: number) {
  return (degres * Math.PI) / 180;
}

// Distance « à vol d'oiseau » entre deux points GPS, en mètres (formule de Haversine)
export function distanceEnMetres(a: Coordonnees, b: Coordonnees) {
  const dLat = versRadians(b.latitude - a.latitude);
  const dLon = versRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(versRadians(a.latitude)) * Math.cos(versRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAYON_TERRE * Math.asin(Math.sqrt(h));
}

// 730 → "730 m", 12 345 → "12,3 km"
export function formaterDistance(metres: number) {
  if (metres < 1000) return `${Math.round(metres)} m`;
  return `${(metres / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;
}

// Résultat du géocodage inverse → "16 bis avenue du Maréchal Foch, 95440 Écouen".
// formattedAddress n'existe que sur Android : on recompose l'adresse à partir de ses parties.
export function formaterAdresse(a: Location.LocationGeocodedAddress) {
  const rue = [a.streetNumber, a.street].filter(Boolean).join(" ") || a.name;
  const ville = [a.postalCode, a.city].filter(Boolean).join(" ");
  return [rue, ville].filter(Boolean).join(", ") || a.formattedAddress || "";
}
