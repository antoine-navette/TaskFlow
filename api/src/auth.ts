import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { env } from "./env.js";

// Coût de bcrypt : 2^10 tours de calcul par hachage, ce qui ralentit d'autant chaque essai d'un attaquant
const COUT_BCRYPT = 10;
// Au-delà, l'utilisateur doit se reconnecter : un token volé ne sert pas indéfiniment
const DUREE_TOKEN = "2h";

// Hachage d'un mot de passe connu de personne : comparé quand l'email n'existe pas, pour que la réponse
// prenne le même temps qu'avec un mauvais mot de passe (sinon la durée révélerait quels emails sont inscrits)
const HACHAGE_FACTICE = bcrypt.hashSync("mot de passe factice", COUT_BCRYPT);

export function hacherMotDePasse(motDePasse: string) {
  return bcrypt.hash(motDePasse, COUT_BCRYPT);
}

// hachage null : utilisateur introuvable, la comparaison a quand même lieu (voir HACHAGE_FACTICE)
export async function verifierMotDePasse(motDePasse: string, hachage: string | null) {
  const correspond = await bcrypt.compare(motDePasse, hachage ?? HACHAGE_FACTICE);
  return hachage !== null && correspond;
}

// Le token ne contient que l'id de l'utilisateur (sub), signé avec JWT_SECRET : il est lisible par tous, mais
// impossible à modifier sans invalider la signature
export function signerToken(utilisateurId: number) {
  return jwt.sign({}, env.jwtSecret, { algorithm: "HS256", subject: String(utilisateurId), expiresIn: DUREE_TOKEN });
}

// Vérifie la signature (avec JWT_SECRET, en HS256 uniquement) et l'expiration. Renvoie null si le token est
// invalide : modifié, signé avec une autre clé, expiré ou mal formé.
export function lireToken(token: string) {
  try {
    const { sub, exp } = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    const utilisateurId = Number(sub);
    if (!Number.isInteger(utilisateurId) || utilisateurId <= 0 || exp === undefined) return null;

    return { utilisateurId, expiration: new Date(exp * 1000) };
  } catch {
    return null;
  }
}
