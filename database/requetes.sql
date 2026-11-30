-- =============================================================================
-- TaskFlow — TP3 : requêtes SQL
-- =============================================================================
-- À exécuter sur une base fraîchement initialisée (schema.sql + data.sql).
-- Les requêtes 8 à 10 modifient les données et la structure : pour repartir
-- d'une base propre, voir le README (docker compose down -v).
-- =============================================================================

-- Les fichiers sont en UTF-8 : on l'indique à la connexion, quel que soit le client
SET NAMES utf8mb4;

USE taskflow;

-- =============================================================================
-- Partie 3 — Requêtes de lecture
-- =============================================================================

-- 1. Toutes les tâches non terminées, de la plus récente à la plus ancienne
SELECT id, titre, date_creation
FROM taches
WHERE terminee = FALSE
ORDER BY date_creation DESC;

-- 2. Titre de chaque tâche avec le nom de sa catégorie (JOIN)
SELECT t.titre, c.nom AS categorie
FROM taches t
INNER JOIN categories c ON c.id = t.categorie_id
ORDER BY t.id;

-- 3. Titre de chaque tâche avec le nom de sa catégorie ET le nom de
--    l'utilisateur propriétaire (double JOIN)
SELECT t.titre, c.nom AS categorie, u.nom AS utilisateur
FROM taches t
INNER JOIN categories c ON c.id = t.categorie_id
INNER JOIN utilisateurs u ON u.id = t.utilisateur_id
ORDER BY t.id;

-- 4. Tâches dont le titre contient un mot donné (LIKE), ici « écran ».
--    La collation utf8mb4_0900_ai_ci ignore la casse et les accents :
--    « Écran » et « écrans » sont aussi trouvés.
SELECT id, titre
FROM taches
WHERE titre LIKE '%écran%'
ORDER BY id;

-- =============================================================================
-- Partie 4 — Requêtes d'agrégation
-- =============================================================================

-- 5. Nombre total de tâches par catégorie (GROUP BY + COUNT).
--    LEFT JOIN depuis categories : une catégorie sans tâche apparaît avec 0.
SELECT c.nom AS categorie, COUNT(t.id) AS nb_taches
FROM categories c
LEFT JOIN taches t ON t.categorie_id = c.id
GROUP BY c.id, c.nom
ORDER BY nb_taches DESC, c.nom;

-- 6. Nombre de tâches par utilisateur
SELECT u.nom AS utilisateur, COUNT(t.id) AS nb_taches
FROM utilisateurs u
LEFT JOIN taches t ON t.utilisateur_id = u.id
GROUP BY u.id, u.nom
ORDER BY nb_taches DESC, u.nom;

-- 7. Uniquement les catégories ayant strictement plus de 2 tâches (HAVING)
SELECT c.nom AS categorie, COUNT(t.id) AS nb_taches
FROM categories c
INNER JOIN taches t ON t.categorie_id = c.id
GROUP BY c.id, c.nom
HAVING COUNT(t.id) > 2
ORDER BY nb_taches DESC, c.nom;

-- =============================================================================
-- Partie 5 — Mises à jour et suppressions
-- =============================================================================

-- 8. Marquer une tâche précise comme terminée (UPDATE), puis vérifier
UPDATE taches
SET terminee = TRUE
WHERE id = 8;

SELECT id, titre, terminee
FROM taches
WHERE id = 8;

-- 9. Supprimer une tâche précise (DELETE), après avoir vérifié avec un SELECT
--    que la condition ne cible que la bonne ligne
SELECT id, titre
FROM taches
WHERE id = 10;

DELETE FROM taches
WHERE id = 10;

-- 10. Ajouter une colonne priorite (VARCHAR, valeur par défaut 'normale')
--     à la table taches (ALTER TABLE), puis vérifier la nouvelle structure
ALTER TABLE taches
ADD COLUMN priorite VARCHAR(20) NOT NULL DEFAULT 'normale';

DESCRIBE taches;
