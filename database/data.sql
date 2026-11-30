-- =============================================================================
-- TaskFlow — TP3 : jeu de données de test
-- =============================================================================
-- 2 utilisateurs, 4 catégories, 12 tâches réparties entre les utilisateurs
-- et les catégories, certaines terminées et d'autres non.
-- À exécuter après schema.sql.
--
-- Mots de passe de test (stockés hashés avec bcrypt, coût 10) :
--   antoine@example.com / antoine123
--   camille@example.com / camille123
-- =============================================================================

-- Les fichiers sont en UTF-8 : on l'indique à la connexion, quel que soit le client
SET NAMES utf8mb4;

USE taskflow;

INSERT INTO utilisateurs (id, nom, email, mot_de_passe, date_creation) VALUES
  (1, 'Antoine Navette', 'antoine@example.com', '$2b$10$.jGjoFgordlBvi.LPynqeuttojah8FBzBJY7kmdDdWgHVWaJ9OCWe', '2026-11-02 09:00:00'),
  (2, 'Camille Martin',  'camille@example.com', '$2b$10$sJL0iQSJELbcKnolHq5uoOti78GIAnCuEMsOWOtxDrfNnkAt0qZT6', '2026-11-03 14:30:00');

INSERT INTO categories (id, nom, couleur) VALUES
  (1, 'Design', '#E37171'),
  (2, 'Dev',    '#71D2E3'),
  (3, 'Setup',  '#E3C571'),
  (4, 'QA',     '#8CE371');

-- Dates de création explicites et distinctes, pour que les tris soient parlants
INSERT INTO taches (id, titre, description, terminee, date_creation, utilisateur_id, categorie_id) VALUES
  (1,  'Installer Expo',              'Créer le projet avec create-expo-app et le lancer dans Expo Go.', TRUE,  '2026-11-04 09:15:00', 1, 3),
  (2,  'Créer la maquette',           'Maquetter les écrans principaux de TaskFlow.',                    TRUE,  '2026-11-04 10:30:00', 2, 1),
  (3,  'Composant TacheCard',         'Composant réutilisable piloté par ses props.',                     TRUE,  '2026-11-05 11:00:00', 1, 2),
  (4,  'Écran d''accueil',            'Afficher la liste des tâches avec une FlatList.',                  TRUE,  '2026-11-06 16:45:00', 1, 2),
  (5,  'Tester sur téléphone',        NULL,                                                               TRUE,  '2026-11-07 08:20:00', 2, 4),
  (6,  'Choisir la palette de couleurs', 'Définir les couleurs de l''application dans couleurs.ts.',      TRUE,  '2026-11-09 13:10:00', 2, 1),
  (7,  'Navigation Stack + Tab',      'Mettre en place les onglets Tâches et Profil.',                    TRUE,  '2026-11-12 10:00:00', 1, 2),
  (8,  'Écran de détail',             'Afficher le détail d''une tâche sélectionnée.',                    FALSE, '2026-11-16 15:25:00', 2, 2),
  (9,  'Installer MySQL avec Docker', 'Lancer MySQL via docker compose plutôt qu''en local.',              TRUE,  '2026-11-23 09:40:00', 1, 3),
  (10, 'Icônes de l''application',    NULL,                                                               FALSE, '2026-11-25 17:05:00', 2, 1),
  (11, 'Créer l''API Express',        'Exposer les tâches via une API REST (TP4).',                       FALSE, '2026-11-27 11:30:00', 1, 2),
  (12, 'Tester les écrans',           'Vérifier les écrans sur Android et iOS.',                          FALSE, '2026-11-29 14:00:00', 1, 4);
