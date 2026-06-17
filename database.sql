-- ============================================================
--  RoomBook – Base de données
--  Gestion de Réservations de Salles
--  2ème Année ESISA – Pr. FENNANE SALMA
-- ============================================================

CREATE DATABASE IF NOT EXISTS roombook CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE roombook;

-- ------------------------------------------------------------
-- Table : salles
-- ------------------------------------------------------------
CREATE TABLE salles (
    id         INT PRIMARY KEY AUTO_INCREMENT,
    nom        VARCHAR(50)  NOT NULL,
    capacite   INT          NOT NULL,
    equipements TEXT,
    couleur    VARCHAR(7)   DEFAULT '#4F86C6'  -- couleur affichage planning
);

-- ------------------------------------------------------------
-- Table : employes
-- ------------------------------------------------------------
CREATE TABLE employes (
    id           INT PRIMARY KEY AUTO_INCREMENT,
    nom          VARCHAR(100) NOT NULL,
    email        VARCHAR(100) NOT NULL UNIQUE,
    departement  VARCHAR(50)
);

-- ------------------------------------------------------------
-- Table : reservations
-- ------------------------------------------------------------
CREATE TABLE reservations (
    id               INT PRIMARY KEY AUTO_INCREMENT,
    salle_id         INT          NOT NULL,
    employe_id       INT          NOT NULL,
    date_reservation DATE         NOT NULL,
    heure_debut      TIME         NOT NULL,
    heure_fin        TIME         NOT NULL,
    titre            VARCHAR(200) NOT NULL,
    statut           ENUM('en_attente','confirmee','annulee') DEFAULT 'en_attente',
    FOREIGN KEY (salle_id)   REFERENCES salles(id)   ON DELETE CASCADE,
    FOREIGN KEY (employe_id) REFERENCES employes(id) ON DELETE CASCADE,
    -- Contrainte : heure_fin doit être après heure_debut
    CONSTRAINT chk_heures CHECK (heure_fin > heure_debut)
);

-- ============================================================
-- Données de test
-- ============================================================

INSERT INTO salles (nom, capacite, equipements, couleur) VALUES
('Salle Azur',    10, 'Vidéoprojecteur, Tableau blanc, Climatisation', '#3B82F6'),
('Salle Jade',     6, 'Écran TV 65", Webcam, Paperboard',              '#10B981'),
('Salle Corail',  20, 'Vidéoprojecteur, Système de visioconférence, Micro', '#F97316');

INSERT INTO employes (nom, email, departement) VALUES
('Amir Benali',     'a.benali@entreprise.ma',   'Informatique'),
('Sara Tazi',       's.tazi@entreprise.ma',      'Marketing'),
('Karim Idrissi',   'k.idrissi@entreprise.ma',  'RH'),
('Nadia Chraibi',   'n.chraibi@entreprise.ma',  'Finance'),
('Youssef Alaoui',  'y.alaoui@entreprise.ma',   'Direction');

-- Réservations sur la semaine courante (dates relatives simulées)
INSERT INTO reservations (salle_id, employe_id, date_reservation, heure_debut, heure_fin, titre, statut) VALUES
(1, 1, CURDATE(),                          '09:00:00', '10:30:00', 'Réunion sprint dev',          'confirmee'),
(2, 2, CURDATE(),                          '11:00:00', '12:00:00', 'Brief campagne Q2',           'confirmee'),
(3, 5, CURDATE(),                          '14:00:00', '16:00:00', 'Assemblée générale',          'confirmee'),
(1, 3, DATE_ADD(CURDATE(), INTERVAL 1 DAY),'09:30:00', '11:00:00', 'Entretiens recrutement',     'en_attente'),
(2, 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY),'13:00:00', '14:00:00', 'Point budget mensuel',       'confirmee'),
(1, 2, DATE_ADD(CURDATE(), INTERVAL 2 DAY),'10:00:00', '11:30:00', 'Revue stratégie marketing',  'confirmee'),
(3, 1, DATE_ADD(CURDATE(), INTERVAL 2 DAY),'15:00:00', '17:00:00', 'Formation interne PHP',      'en_attente'),
(2, 5, DATE_ADD(CURDATE(), INTERVAL 3 DAY),'09:00:00', '10:00:00', 'Comité de direction',        'confirmee'),
(1, 4, DATE_ADD(CURDATE(), INTERVAL 4 DAY),'11:00:00', '12:30:00', 'Audit financier Q1',         'confirmee'),
(3, 3, DATE_ADD(CURDATE(), INTERVAL 4 DAY),'14:30:00', '16:00:00', 'Séminaire RH bien-être',     'en_attente');

-- ============================================================
-- Requêtes utiles (exemples)
-- ============================================================

-- 1. Planning du jour (toutes salles)
-- SELECT r.id, s.nom AS salle, e.nom AS employe, r.heure_debut, r.heure_fin, r.titre, r.statut
-- FROM reservations r
-- JOIN salles s   ON r.salle_id   = s.id
-- JOIN employes e ON r.employe_id = e.id
-- WHERE r.date_reservation = CURDATE()
-- ORDER BY r.heure_debut;

-- 2. Vérification conflit avant insertion
-- SELECT COUNT(*) AS conflit FROM reservations
-- WHERE salle_id = ? AND date_reservation = ?
--   AND statut != 'annulee'
--   AND heure_debut < ? AND heure_fin > ?;

-- 3. Total réservations par salle ce mois-ci
-- SELECT s.nom, COUNT(r.id) AS total
-- FROM salles s
-- LEFT JOIN reservations r ON s.id = r.salle_id
--   AND MONTH(r.date_reservation) = MONTH(CURDATE())
-- GROUP BY s.id ORDER BY total DESC;

-- 4. Réservations en attente
-- SELECT r.id, s.nom AS salle, e.nom AS employe, r.date_reservation, r.titre
-- FROM reservations r
-- JOIN salles s   ON r.salle_id   = s.id
-- JOIN employes e ON r.employe_id = e.id
-- WHERE r.statut = 'en_attente' ORDER BY r.date_reservation, r.heure_debut;
