import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";

const LARGEUR_MAX = 1280;

// Réduit la photo à 1280 px de large (hauteur proportionnelle) et la réenregistre en JPEG compressé :
// une photo de téléphone (4000 px, plusieurs Mo) passe à quelques centaines de Ko avant l'envoi.
export async function compresserPhoto(photo: ImagePickerAsset) {
  const contexte = ImageManipulator.manipulate(photo.uri);
  // Jamais agrandie : une image déjà petite garde sa taille
  if (photo.width > LARGEUR_MAX) contexte.resize({ width: LARGEUR_MAX });
  const image = await contexte.renderAsync();
  const resultat = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 });
  // Objets natifs : libérés sans attendre le ramasse-miettes
  image.release();
  contexte.release();
  return resultat;
}
