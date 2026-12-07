-- LAMIGLUMINA DATABASE
-- MariaDB / phpMyAdmin compatible version
-- Import this file into the selected database.
-- WARNING: This file drops and recreates the LamigLumina tables.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS aircon_units;
DROP TABLE IF EXISTS technicians;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
    id INT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer','dispatcher','technician') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE technicians (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    specialization VARCHAR(150),
    contact_number VARCHAR(20),
    availability_status ENUM('available','occupied','maintenance') DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE aircon_units (
    id INT NOT NULL AUTO_INCREMENT,
    customer_id INT NOT NULL,
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100),
    unit_type ENUM('window_type','split_type','floor_mounted','cassette_type') NOT NULL,
    location VARCHAR(255) NOT NULL,
    last_service_date DATE,
    next_cleaning_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bookings (
    id INT NOT NULL AUTO_INCREMENT,
    customer_id INT NOT NULL,
    unit_id INT NOT NULL,
    technician_id INT DEFAULT NULL,
    service_type ENUM('general_cleaning','deep_cleaning','repair','installation','maintenance') NOT NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM('pending','confirmed','in_progress','completed','cancelled') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_booking_time CHECK (end_time > start_time),
    INDEX idx_technician_schedule (technician_id, booking_date, start_time, end_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add relationships after all four tables exist.
ALTER TABLE technicians
    ADD CONSTRAINT fk_technicians_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE;

ALTER TABLE aircon_units
    ADD CONSTRAINT fk_aircon_units_customer
    FOREIGN KEY (customer_id) REFERENCES users(id)
    ON DELETE CASCADE;

ALTER TABLE bookings
    ADD CONSTRAINT fk_bookings_customer
    FOREIGN KEY (customer_id) REFERENCES users(id)
    ON DELETE CASCADE,
    ADD CONSTRAINT fk_bookings_unit
    FOREIGN KEY (unit_id) REFERENCES aircon_units(id)
    ON DELETE CASCADE,
    ADD CONSTRAINT fk_bookings_technician
    FOREIGN KEY (technician_id) REFERENCES technicians(id)
    ON DELETE SET NULL;

-- NEW DEMO ACCOUNTS
-- Password for all three: Bernales123
INSERT INTO users (id, full_name, email, password, role) VALUES
(1, 'Dispatcher', 'occ.bernales.lordjeric@gmail.com', '$2y$12$lXaoezni9baXB3UZSk6o7egLg1.smmQCFAtyrNuClLdx30EL/h9jC', 'dispatcher'),
(2, 'Kyla', 'Kyla@gmail.com', '$2y$12$lXaoezni9baXB3UZSk6o7egLg1.smmQCFAtyrNuClLdx30EL/h9jC', 'technician'),
(3, 'Mark', 'Mark@gmail.com', '$2y$12$lXaoezni9baXB3UZSk6o7egLg1.smmQCFAtyrNuClLdx30EL/h9jC', 'customer');

INSERT INTO technicians (id, user_id, specialization, contact_number, availability_status)
VALUES (1, 2, 'Aircon Service and Maintenance', NULL, 'available');

INSERT INTO aircon_units
(id, customer_id, brand, model, unit_type, location, last_service_date, next_cleaning_date)
VALUES
(1, 3, 'Carrier', 'WCARZ010EE', 'window_type', 'Living Room', '2026-06-01', '2026-12-01'),
(2, 3, 'Daikin', 'FTKC25', 'split_type', 'Bedroom', '2026-05-15', '2026-11-15');

INSERT INTO bookings
(customer_id, unit_id, technician_id, service_type, booking_date, start_time, end_time, status, notes)
VALUES
(3, 1, 1, 'general_cleaning', '2026-12-10', '09:00:00', '10:00:00', 'confirmed', 'First scheduled cleaning'),
(3, 2, 1, 'deep_cleaning', '2026-12-10', '10:00:00', '11:00:00', 'confirmed', 'Second scheduled cleaning');

-- Overlap test (do not execute; expected to be rejected by application scheduling logic):
-- INSERT INTO bookings
-- (customer_id, unit_id, technician_id, service_type, booking_date, start_time, end_time, status, notes)
-- VALUES (3, 1, 1, 'repair', '2026-12-10', '09:30:00', '10:30:00', 'confirmed', 'Overlapping booking test');
