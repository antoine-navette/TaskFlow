#!/usr/bin/env bash
# Teste les 5 endpoints de l'API avec curl, dans l'ordre de la partie 2 de l'énoncé du TP4,
# et affiche pour chaque requête la commande, le code HTTP et la réponse (JSON indenté).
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

requete "GET /api/taches renvoie la liste complète avec le nom de la catégorie (JOIN)" \
  "$API_URL/api/taches"

requete "GET /api/taches/:id renvoie le détail d'une tâche" \
  "$API_URL/api/taches/1"

requete "GET /api/taches/:id renvoie 404 pour un id inexistant" \
  "$API_URL/api/taches/9999"

requete "POST /api/taches crée une tâche et renvoie un code 201" \
  -X POST "${JSON[@]}" -d '{"titre":"Tester l API avec curl","categorie_id":2}' "$API_URL/api/taches"
ID=$(node -e 'console.log(JSON.parse(process.argv[1]).id)' "$DERNIER_CORPS")

requete "POST /api/taches sans titre renvoie un code 400" \
  -X POST "${JSON[@]}" -d '{"categorie_id":2}' "$API_URL/api/taches"

requete "PUT /api/taches/:id met à jour le champ terminee" \
  -X PUT "${JSON[@]}" -d '{"terminee":true}' "$API_URL/api/taches/$ID"

requete "PUT /api/taches/:id renvoie 404 pour un id inexistant" \
  -X PUT "${JSON[@]}" -d '{"terminee":true}' "$API_URL/api/taches/9999"

requete "DELETE /api/taches/:id supprime la tâche (204, sans contenu)" \
  -X DELETE "$API_URL/api/taches/$ID"

requete "GET /api/taches/:id après suppression : la tâche n'existe plus (404)" \
  "$API_URL/api/taches/$ID"
