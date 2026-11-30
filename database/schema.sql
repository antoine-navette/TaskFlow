-- =============================================================================
-- TaskFlow — TP3 : schéma de la base de données
-- =============================================================================
-- 3 tables : utilisateurs, categories, taches.
-- Ordre de création : utilisateurs et categories AVANT taches,
-- puisque taches les référence via des clés étrangères.
--
-- Le script peut être relancé : les tables sont supprimées puis recréées
-- (dans l'ordre inverse, à cause des clés étrangères).
-- =============================================================================

-- Les fichiers sont en UTF-8 : on l'indique à la connexion, quel que soit le client
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS taskflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE taskflow;

DROP TABLE IF EXISTS taches;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS utilisateurs;

-- -----------------------------------------------------------------------------
-- Utilisateurs de l'application
-- -----------------------------------------------------------------------------
CREATE TABLE utilisateurs (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nom           VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  NOT NULL,
  mot_de_passe  VARCHAR(255)  NOT NULL COMMENT 'Hash bcrypt, jamais le mot de passe en clair',
  date_creation DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_utilisateurs_email UNIQUE (email)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- Catégories de tâches (Design, Dev…), avec une couleur hexadécimale pour l'app
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
  id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom     VARCHAR(50)  NOT NULL,
  couleur CHAR(7)      NOT NULL DEFAULT '#71D2E3' COMMENT 'Format #RRGGBB',
  PRIMARY KEY (id),
  CONSTRAINT uq_categories_nom UNIQUE (nom),
  CONSTRAINT ck_categories_couleur CHECK (couleur REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- Tâches : chacune appartient à un utilisateur et peut avoir une catégorie
-- -----------------------------------------------------------------------------
CREATE TABLE taches (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  titre          VARCHAR(255) NOT NULL,
  description    TEXT         NULL,
  terminee       BOOLEAN      NOT NULL DEFAULT FALSE,
  date_creation  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  utilisateur_id INT UNSIGNED NOT NULL,
  categorie_id   INT UNSIGNED NULL,
  PRIMARY KEY (id),
  -- Supprimer un utilisateur supprime ses tâches
  CONSTRAINT fk_taches_utilisateur
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
    ON DELETE CASCADE,
  -- Supprimer une catégorie conserve les tâches, sans catégorie
  CONSTRAINT fk_taches_categorie
    FOREIGN KEY (categorie_id) REFERENCES categories (id)
    ON DELETE SET NULL
) ENGINE = InnoDB;
