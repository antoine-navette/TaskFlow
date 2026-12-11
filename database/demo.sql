-- =============================================================================
-- TaskFlow — TP6 : jeu de données de démonstration (soutenance)
-- =============================================================================
-- Remplace toutes les tâches par un jeu réaliste, pour les deux comptes de data.sql :
--   antoine@example.com / antoine123 : 9 tâches (4 terminées)
--   camille@example.com / camille123 : 5 tâches (2 terminées)
-- avec des catégories, des lieux (adresse + coordonnées) et des échéances.
--
-- Les dates sont calculées à partir du moment où le script est lancé (en UTC, comme toutes les dates de la
-- base) : les échéances restent toujours à venir. À relancer juste avant la démonstration :
--   docker compose exec -T mysql mysql -utaskflow -ptaskflow --default-character-set=utf8mb4 taskflow \
--     < database/demo.sql
--
-- Les comptes, les catégories et la structure ne sont pas modifiés. Aucune tâche n'a de photo (le fichier
-- doit exister dans api/uploads/) : la photo se montre en direct pendant la démonstration.
-- Les rappels ne sont pas créés par ce script : ils sont programmés par le téléphone, à l'ajout d'une tâche.
-- =============================================================================

SET NAMES utf8mb4;

USE taskflow;

-- Minuit (UTC) du jour où le script est lancé : les échéances sont fixées à une heure précise d'un jour donné
SET @aujourdhui = CAST(UTC_DATE() AS DATETIME);
SET @maintenant = UTC_TIMESTAMP();

DELETE FROM taches;

-- Ids explicites : la tâche 1 appartient à Antoine et la 2 à Camille, comme dans data.sql
-- (api/scripts/tester-api.sh s'en sert pour vérifier l'isolement entre utilisateurs)
INSERT INTO taches
  (id, titre, description, terminee, date_creation, utilisateur_id, categorie_id,
   latitude, longitude, adresse, date_echeance)
VALUES
  -- Antoine
  (1, 'Préparer la soutenance TaskFlow',
      'Slides, plan de la démonstration et réponses aux questions sur la sécurité.',
      FALSE, @maintenant - INTERVAL 3 DAY, 1, 2,
      NULL, NULL, NULL, @aujourdhui + INTERVAL 2 DAY + INTERVAL 13 HOUR),
  (3, 'Répéter la démonstration de bout en bout',
      'Inscription, connexion, ajout avec lieu et photo, rappel, secousse, temps réel sur deux téléphones.',
      FALSE, @maintenant - INTERVAL 1 DAY, 1, 4,
      NULL, NULL, NULL, @aujourdhui + INTERVAL 1 DAY + INTERVAL 16 HOUR),
  (4, 'Imprimer le support de soutenance',
      'À la bibliothèque, avant la fermeture.',
      FALSE, @maintenant - INTERVAL 2 HOUR, 1, NULL,
      48.833603, 2.375800, 'Quai François Mauriac, 75013 Paris',
      @aujourdhui + INTERVAL 1 DAY + INTERVAL 17 HOUR),
  (5, 'Rendre le TP6 sur GitHub',
      'Pousser la branche tp6 et le tag tp6-fin, puis envoyer le lien au professeur.',
      FALSE, @maintenant - INTERVAL 1 DAY, 1, 2,
      NULL, NULL, NULL, @aujourdhui + INTERVAL 3 DAY + INTERVAL 21 HOUR),
  (6, 'Corriger l''affichage des longues adresses',
      'Le texte déborde sur les petits écrans.',
      FALSE, @maintenant - INTERVAL 2 DAY, 1, 1,
      NULL, NULL, NULL, NULL),
  (7, 'Tester l''application sur Android et iOS',
      NULL,
      TRUE, @maintenant - INTERVAL 4 DAY, 1, 4,
      NULL, NULL, NULL, NULL),
  (8, 'Mettre à jour Expo Go sur le téléphone de démonstration',
      NULL,
      TRUE, @maintenant - INTERVAL 5 DAY, 1, 3,
      NULL, NULL, NULL, NULL),
  (9, 'Choisir les couleurs de l''écran de connexion',
      'Reprendre la palette de couleurs.ts.',
      TRUE, @maintenant - INTERVAL 6 DAY, 1, 1,
      NULL, NULL, NULL, NULL),
  (10, 'Réserver une salle pour répéter',
      'Salle de travail en groupe, 2 heures.',
      TRUE, @maintenant - INTERVAL 7 DAY, 1, NULL,
      48.847044, 2.345864, '10 Place du Panthéon, 75005 Paris',
      @aujourdhui - INTERVAL 5 DAY + INTERVAL 9 HOUR),

  -- Camille
  (2, 'Maquetter l''écran de profil',
      'Avatar, statistiques et bouton de déconnexion.',
      FALSE, @maintenant - INTERVAL 2 DAY, 2, 1,
      NULL, NULL, NULL, @aujourdhui + INTERVAL 1 DAY + INTERVAL 9 HOUR),
  (11, 'Relire la documentation de l''API',
      'Vérifier les exemples de /docs pour l''inscription et la connexion.',
      FALSE, @maintenant - INTERVAL 1 DAY, 2, 2,
      NULL, NULL, NULL, NULL),
  (12, 'Acheter un câble USB-C',
      'Pour brancher le téléphone de démonstration au vidéoprojecteur.',
      FALSE, @maintenant - INTERVAL 5 HOUR, 2, 3,
      48.841234, 2.320887, 'Place Raoul Dautry, 75015 Paris',
      @aujourdhui + INTERVAL 1 DAY + INTERVAL 11 HOUR),
  (13, 'Préparer le jeu de données de démonstration',
      NULL,
      TRUE, @maintenant - INTERVAL 3 DAY, 2, 2,
      NULL, NULL, NULL, NULL),
  (14, 'Vérifier les messages d''erreur',
      'Réseau coupé, session expirée, mauvais mot de passe.',
      TRUE, @maintenant - INTERVAL 2 DAY, 2, 4,
      NULL, NULL, NULL, NULL);

-- Vérification : tâches par utilisateur
SELECT u.email, COUNT(t.id) AS taches, SUM(t.terminee) AS terminees, COUNT(t.date_echeance) AS avec_echeance
FROM utilisateurs u
LEFT JOIN taches t ON t.utilisateur_id = u.id
GROUP BY u.id, u.email
ORDER BY u.id;
