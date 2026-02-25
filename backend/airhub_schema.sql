-- Create the database
CREATE DATABASE airhub;

-- Connect to the database
\c airhub;

-- 1. Create a central Users table to tie all these details together
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    -- Optional extended profile fields used on the Personal tab
    date_of_birth DATE,
    gender VARCHAR(50),
    nationality VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Contact Info Table
CREATE TABLE IF NOT EXISTS contact_info (
    contact_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    phone_number VARCHAR(20),
    -- Optional alternate phone used on the Contact tab
    alternate_phone VARCHAR(20),
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    zip_code VARCHAR(20),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Identification Detail Table
CREATE TABLE IF NOT EXISTS identification_detail (
    identification_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    id_type VARCHAR(50) NOT NULL, -- e.g., 'Passport', 'National ID'
    id_number VARCHAR(100) NOT NULL,
    expiry_date DATE,
    issuing_country VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Booking Preferences Table
CREATE TABLE IF NOT EXISTS booking_preferences (
    preference_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    seat_preference VARCHAR(50),          -- 'Window', 'Aisle', etc.
    bed_preference VARCHAR(50),           -- 'Single', 'Double', etc.
    smoking_preference VARCHAR(50),       -- 'Smoking', 'Non-Smoking'
    floor_preference VARCHAR(50),         -- 'Low Floor', 'Mid Floor', etc.
    view_preference VARCHAR(50),          -- 'City View', 'Sea View', etc.
    meal_preference VARCHAR(100),         -- 'Vegetarian', 'Gluten-Free', etc.
    special_assistance BOOLEAN DEFAULT FALSE,
    home_airport VARCHAR(10)
);

-- 5. Payment Info Table (Strips sensitive data, retains tokens/metadata)
CREATE TABLE IF NOT EXISTS payment_info (
    payment_method_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    card_type VARCHAR(50), -- 'Visa', 'Mastercard'
    last_four_digits VARCHAR(4),
    expiry_month INTEGER,
    expiry_year INTEGER,
    payment_token VARCHAR(255), -- For interacting with Stripe/Payment Gateway
    billing_address TEXT
);

-- 6. Loyalty Membership Table
CREATE TABLE IF NOT EXISTS loyalty_membership (
    membership_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    program_name VARCHAR(100) DEFAULT 'Airhub Rewards',
    membership_number VARCHAR(100) UNIQUE,
    tier_level VARCHAR(50) DEFAULT 'Silver',
    points_balance INTEGER DEFAULT 0,
    joined_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    corporate_account VARCHAR(100)
);

-- 7. Account Settings Table
CREATE TABLE IF NOT EXISTS account_settings (
    setting_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    receive_promotions BOOLEAN DEFAULT TRUE,
    receive_booking_updates BOOLEAN DEFAULT TRUE,
    two_factor_auth_enabled BOOLEAN DEFAULT FALSE,
    preferred_currency VARCHAR(10) DEFAULT 'USD',
    preferred_language VARCHAR(50) DEFAULT 'en-US'
);

-- 8. Booking Table
CREATE TABLE IF NOT EXISTS booking (
    booking_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    booking_reference VARCHAR(50) UNIQUE NOT NULL, -- PNR Code
    departure_airport VARCHAR(10),
    arrival_airport VARCHAR(10),
    departure_date TIMESTAMP NOT NULL,
    arrival_date TIMESTAMP NOT NULL,
    status VARCHAR(50) DEFAULT 'CONFIRMED', -- 'CONFIRMED', 'CANCELLED', 'PENDING'
    total_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Cancellation History Table
CREATE TABLE IF NOT EXISTS cancellation_history (
    cancellation_id SERIAL PRIMARY KEY,
    booking_id INTEGER REFERENCES booking(booking_id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    cancellation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reason TEXT,
    refund_amount DECIMAL(10, 2),
    refund_status VARCHAR(50) -- 'PENDING', 'PROCESSED', 'DENIED'
);
