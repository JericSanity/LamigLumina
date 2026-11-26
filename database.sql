-- Your tables and sample data.
-- The server imports this file into YOUR database whenever it changes
-- (that resets the tables, so keep your sample data in here).
-- Do NOT add CREATE DATABASE or USE lines; the server picks the database for you.

-- CREATE TABLE notes (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   title VARCHAR(200) NOT NULL,
--   created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- INSERT INTO notes (title) VALUES
--   ('Welcome! This note came from database.sql'),
--   ('Edit or delete me to test your API');


-- =============================================
-- PROJECT: LAMIGLUMINA
-- AIRCON SERVICE BOOKING SYSTEM
-- ACTIVITY #3 - THE DATABASE
-- =============================================

-- =============================================
-- TABLE 1: USERS
-- =============================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer','dispatcher','technician') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================
-- TABLE 2: TECHNICIANS
-- =============================================

CREATE TABLE technicians (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    specialization VARCHAR(150),
    contact_number VARCHAR(20),
    availability_status ENUM(
        'available',
        'occupied',
        'maintenance'
    ) DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- TABLE 3: AIRCON UNITS
-- =============================================

CREATE TABLE aircon_units (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100),
    unit_type ENUM(
        'window_type',
        'split_type',
        'floor_mounted',
        'cassette_type'
    ) NOT NULL,
    location VARCHAR(255) NOT NULL,
    last_service_date DATE,
    next_cleaning_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (customer_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- TABLE 4: BOOKINGS
-- =============================================

CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    unit_id INT NOT NULL,
    technician_id INT DEFAULT NULL,
    service_type ENUM(
        'general_cleaning',
        'deep_cleaning',
        'repair',
        'installation',
        'maintenance'
    ) NOT NULL,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status ENUM(
        'pending',
        'confirmed',
        'in_progress',
        'completed',
        'cancelled'
    ) DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (customer_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (unit_id)
        REFERENCES aircon_units(id)
        ON DELETE CASCADE,

    FOREIGN KEY (technician_id)
        REFERENCES technicians(id)
        ON DELETE SET NULL,

    CHECK (end_time > start_time),

    INDEX idx_technician_schedule (
        technician_id,
        booking_date,
        start_time,
        end_time
    )
) ENGINE=InnoDB;

-- =============================================
-- SAMPLE DATA
-- =============================================

-- USERS
-- Password for all sample accounts: password

INSERT INTO users
(id, full_name, email, password, role)
VALUES
(1, 'Juan Dela Cruz', 'juan@gmail.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'customer'),

(2, 'Maria Santos', 'maria@gmail.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'customer'),

(3, 'Admin Dispatcher', 'admin@gmail.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'dispatcher'),

(4, 'Pedro Technician', 'pedro@gmail.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'technician'),

(5, 'Jose Technician', 'jose@gmail.com',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', 'technician');

-- TECHNICIANS

INSERT INTO technicians
(id, user_id, specialization, contact_number, availability_status)
VALUES
(1, 4, 'Window and Split Type', '09123456789', 'available'),
(2, 5, 'Aircon Repair and Maintenance', '09987654321', 'available');

-- AIRCON UNITS

INSERT INTO aircon_units
(id, customer_id, brand, model, unit_type, location,
 last_service_date, next_cleaning_date)
VALUES
(1, 1, 'Carrier', 'WCARZ010EE', 'window_type',
 'Living Room', '2026-06-01', '2026-12-01'),

(2, 1, 'Daikin', 'FTKC25', 'split_type',
 'Bedroom', '2026-05-15', '2026-11-15'),

(3, 2, 'LG', 'LA100GC', 'window_type',
 'Office', '2026-04-10', '2026-10-10');

-- =============================================
-- TEST BOOKINGS
-- =============================================

-- PASS RULE:
-- Technician 1 has a booking from 9 AM to 10 AM.
-- Technician 1 can accept another booking from
-- 10 AM to 11 AM because there is no overlap.

INSERT INTO bookings
(customer_id, unit_id, technician_id, service_type,
 booking_date, start_time, end_time, status, notes)
VALUES
(1, 1, 1, 'general_cleaning',
 '2026-12-10', '09:00:00', '10:00:00',
 'confirmed', 'First scheduled cleaning'),

(1, 2, 1, 'deep_cleaning',
 '2026-12-10', '10:00:00', '11:00:00',
 'confirmed', 'Second scheduled cleaning'),

(2, 3, 2, 'general_cleaning',
 '2026-12-10', '09:00:00', '11:00:00',
 'confirmed', 'Another technician schedule');

-- =============================================
-- TEST CASE THAT SHOULD FAIL
-- =============================================

-- DO NOT RUN THIS INSERT DIRECTLY.
-- It should FAIL because technician 1 is already
-- booked from 9 AM to 10 AM and 10 AM to 11 AM.
--
-- INSERT INTO bookings
-- (customer_id, unit_id, technician_id, service_type,
-- booking_date, start_time, end_time, status, notes)
-- VALUES
-- (1, 1, 1, 'repair',
-- '2026-12-10', '09:30:00', '10:30:00',
-- 'confirmed', 'TEST: overlapping booking');

-- =============================================
-- END OF DATABASE.SQL
-- =============================================
