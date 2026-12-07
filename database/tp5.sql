-- =============================================================================
-- TaskFlow — TP5 : colonnes des fonctionnalités connectées
-- =============================================================================
-- Ajoute à la table taches :
--   - le lieu : latitude, longitude et adresse lisible (géocodage inverse) ;
--   - la photo jointe : photo_url (chemin servi par l'API, ex. /uploads/xxx.jpg) ;
--   - l'échéance : date_echeance, pour le rappel par notification.
-- Toutes les colonnes sont facultatives : les tâches existantes restent valides.
--
-- Exécuté automatiquement après schema.sql et data.sql sur une base neuve
-- (voir compose.yaml). Sur une base déjà initialisée, à lancer une seule fois.
-- =============================================================================

-- Les fichiers sont en UTF-8 : on l'indique à la connexion, quel que soit le client
SET NAMES utf8mb4;

USE taskflow;

ALTER TABLE taches
  ADD COLUMN latitude      DECIMAL(9, 6) NULL COMMENT 'Degrés décimaux, de -90 à 90',
  ADD COLUMN longitude     DECIMAL(9, 6) NULL COMMENT 'Degrés décimaux, de -180 à 180',
  ADD COLUMN adresse       VARCHAR(255)  NULL COMMENT 'Adresse lisible obtenue par géocodage inverse',
  ADD COLUMN photo_url     VARCHAR(255)  NULL COMMENT 'Chemin de la photo servie par l''API',
  ADD COLUMN date_echeance DATETIME      NULL COMMENT 'Échéance, rappel 1 h avant',
  ADD CONSTRAINT ck_taches_latitude CHECK (latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT ck_taches_longitude CHECK (longitude BETWEEN -180 AND 180),
  -- Un lieu a toujours ses deux coordonnées, ou aucune
  ADD CONSTRAINT ck_taches_coordonnees CHECK ((latitude IS NULL) = (longitude IS NULL));
