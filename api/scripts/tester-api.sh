#!/usr/bin/env bash
# Teste l'API avec curl et affiche pour chaque requête la commande, le code HTTP et la réponse (JSON indenté) :
# d'abord l'authentification et la protection des routes (TP6), puis les 5 endpoints des tâches, dans l'ordre
# de la partie 2 de l'énoncé du TP4, et enfin l'isolement entre utilisateurs (TP6).
# Comptes de test : ceux de database/data.sql (antoine@example.com / antoine123, camille@example.com / camille123).
# L'API doit tourner (npm run dev). Usage : npm run test:curl (écrit resultats-tests.txt)
set -euo pipefail

API_URL="${API_URL:-http://localhost:3000}"

# requete "<description>" <arguments curl…>
requete() {
  local description="$1"
  shift
  echo "### $description"
  # Commande affichée telle qu'on la taperait : arguments avec espaces ou JSON entre apostrophes
  local commande="curl" argument
  for argument in "$@"; do
    # Les tokens (plus de 150 caractères) sont affichés sous le nom de leur variable
    argument="${argument//"${TOKEN:-<aucun>}"/\$TOKEN}"
    argument="${argument//"${TOKEN_CAMILLE:-<aucun>}"/\$TOKEN_CAMILLE}"
    argument="${argument//"${TOKEN_MODIFIE:-<aucun>}"/\$TOKEN_MODIFIE}"
    if [[ "$argument" =~ [[:space:]\"{}] ]]; then commande+=" '$argument'"; else commande+=" $argument"; fi
  done
  echo "\$ $commande"
  local reponse
  reponse=$(curl -s -w '\n%{http_code}' "$@")
  local code="${reponse##*$'\n'}"
  local corps="${reponse%$'\n'*}"
  echo "→ HTTP $code"
  if [ -n "$corps" ]; then
    node -e 'console.log(JSON.stringify(JSON.parse(process.argv[1]), null, 2))' "$corps"
  fi
  echo
  # Dernier corps de réponse, pour réutiliser l'id de la tâche créée
  DERNIER_CORPS="$corps"
}

JSON=(-H "Content-Type: application/json")

# champ "<champ>" : lit un champ du dernier corps de réponse
champ() {
  node -e 'console.log(JSON.parse(process.argv[1])[process.argv[2]])' "$DERNIER_CORPS" "$1"
}

echo "=============== Authentification (TP6) ==============="
echo

requete "POST /api/connexion avec un mauvais mot de passe renvoie 401" \
  -X POST "${JSON[@]}" -d '{"email":"antoine@example.com","mot_de_passe":"mauvais"}' "$API_URL/api/connexion"

requete "POST /api/connexion avec un email inconnu renvoie la même 401" \
  -X POST "${JSON[@]}" -d '{"email":"inconnu@example.com","mot_de_passe":"mauvais"}' "$API_URL/api/connexion"

requete "POST /api/inscription avec un email déjà utilisé renvoie 409" \
  -X POST "${JSON[@]}" -d '{"nom":"Antoine","email":"antoine@example.com","mot_de_passe":"nouveau-mot-de-passe"}' \
  "$API_URL/api/inscription"

requete "POST /api/connexion renvoie un token (Antoine)" \
  -X POST "${JSON[@]}" -d '{"email":"antoine@example.com","mot_de_passe":"antoine123"}' "$API_URL/api/connexion"
TOKEN=$(champ token)

requete "POST /api/connexion renvoie un token (Camille)" \
  -X POST "${JSON[@]}" -d '{"email":"camille@example.com","mot_de_passe":"camille123"}' "$API_URL/api/connexion"
TOKEN_CAMILLE=$(champ token)

# Token d'Antoine dont on remplace l'utilisateur (sub) par celui de Camille, sans pouvoir refaire la signature
TOKEN_MODIFIE=$(node -e '
  const [entete, contenu, signature] = process.argv[1].split(".");
  const donnees = JSON.parse(Buffer.from(contenu, "base64url"));
  donnees.sub = "2";
  console.log([entete, Buffer.from(JSON.stringify(donnees)).toString("base64url"), signature].join("."));
' "$TOKEN")

requete "GET /api/taches sans token renvoie 401" \
  "$API_URL/api/taches"

requete "GET /api/taches avec un token modifié (sub changé) renvoie 401 : la signature ne correspond plus" \
  -H "Authorization: Bearer $TOKEN_MODIFIE" "$API_URL/api/taches"

requete "GET /api/taches sans le préfixe Bearer renvoie 401" \
  -H "Authorization: $TOKEN" "$API_URL/api/taches"

AUTH=(-H "Authorization: Bearer $TOKEN")

echo "=============== Tâches d'Antoine (TP4, avec token) ==============="
echo
requete "GET /api/taches renvoie les tâches de l'utilisateur connecté avec le nom de la catégorie (JOIN)" \
  "${AUTH[@]}" "$API_URL/api/taches"

requete "GET /api/taches/:id renvoie le détail d'une tâche" \
  "${AUTH[@]}" "$API_URL/api/taches/1"

requete "GET /api/taches/:id renvoie 404 pour un id inexistant" \
  "${AUTH[@]}" "$API_URL/api/taches/9999"

requete "POST /api/taches crée une tâche et renvoie un code 201" \
  -X POST "${AUTH[@]}" "${JSON[@]}" -d '{"titre":"Tester l API avec curl","categorie_id":2}' "$API_URL/api/taches"
ID=$(champ id)

requete "POST /api/taches sans titre renvoie un code 400" \
  -X POST "${AUTH[@]}" "${JSON[@]}" -d '{"categorie_id":2}' "$API_URL/api/taches"

requete "PUT /api/taches/:id met à jour le champ terminee" \
  -X PUT "${AUTH[@]}" "${JSON[@]}" -d '{"terminee":true}' "$API_URL/api/taches/$ID"

requete "PUT /api/taches/:id renvoie 404 pour un id inexistant" \
  -X PUT "${AUTH[@]}" "${JSON[@]}" -d '{"terminee":true}' "$API_URL/api/taches/9999"

requete "DELETE /api/taches/:id supprime la tâche (204, sans contenu)" \
  -X DELETE "${AUTH[@]}" "$API_URL/api/taches/$ID"

requete "GET /api/taches/:id après suppression : la tâche n'existe plus (404)" \
  "${AUTH[@]}" "$API_URL/api/taches/$ID"

echo "=============== Isolement entre utilisateurs (TP6) ==============="
echo

requete "GET /api/taches/2 : tâche de Camille, introuvable pour Antoine (404)" \
  "${AUTH[@]}" "$API_URL/api/taches/2"

requete "PUT /api/taches/1 : Camille ne peut pas modifier une tâche d'Antoine (404)" \
  -X PUT -H "Authorization: Bearer $TOKEN_CAMILLE" "${JSON[@]}" -d '{"titre":"Piraté"}' "$API_URL/api/taches/1"

requete "DELETE /api/taches/1 : Camille ne peut pas la supprimer non plus (404)" \
  -X DELETE -H "Authorization: Bearer $TOKEN_CAMILLE" "$API_URL/api/taches/1"

requete "GET /api/taches/1 : la tâche d'Antoine est intacte" \
  "${AUTH[@]}" "$API_URL/api/taches/1"
