# Schéma de la base `taskflow`

```mermaid
erDiagram
    utilisateurs ||--o{ taches : "possède"
    categories |o--o{ taches : "classe"

    utilisateurs {
        INT_UNSIGNED id PK "AUTO_INCREMENT"
        VARCHAR_100 nom "NOT NULL"
        VARCHAR_255 email UK "NOT NULL"
        VARCHAR_255 mot_de_passe "NOT NULL, hash bcrypt"
        DATETIME date_creation "NOT NULL, défaut CURRENT_TIMESTAMP"
    }

    categories {
        INT_UNSIGNED id PK "AUTO_INCREMENT"
        VARCHAR_50 nom UK "NOT NULL"
        CHAR_7 couleur "NOT NULL, format #RRGGBB"
    }

    taches {
        INT_UNSIGNED id PK "AUTO_INCREMENT"
        VARCHAR_255 titre "NOT NULL"
        TEXT description "NULL"
        BOOLEAN terminee "NOT NULL, défaut FALSE"
        DATETIME date_creation "NOT NULL, défaut CURRENT_TIMESTAMP"
        INT_UNSIGNED utilisateur_id FK "NOT NULL"
        INT_UNSIGNED categorie_id FK "NULL"
    }
```

## Relations

| Relation                 | Cardinalité                                                        | Clé étrangère                                | Suppression du parent                                  |
| ------------------------ | ------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------ |
| utilisateurs → taches    | Un utilisateur possède 0..n tâches ; une tâche a exactement 1 utilisateur | `taches.utilisateur_id` → `utilisateurs.id` | `ON DELETE CASCADE` : ses tâches sont supprimées       |
| categories → taches      | Une catégorie classe 0..n tâches ; une tâche a 0 ou 1 catégorie    | `taches.categorie_id` → `categories.id`      | `ON DELETE SET NULL` : les tâches restent, sans catégorie |

## Contraintes

- `utilisateurs.email` et `categories.nom` sont uniques.
- `categories.couleur` doit respecter le format `#RRGGBB` (contrainte `CHECK`).
- `taches.terminee` est un `BOOLEAN`, stocké par MySQL en `TINYINT(1)` (0 ou 1).
- La colonne `taches.priorite` (`VARCHAR(20)`, défaut `'normale'`) n'est pas dans `schema.sql` : elle est ajoutée par la requête 10 de `requetes.sql` (`ALTER TABLE`), comme demandé par l'énoncé.
