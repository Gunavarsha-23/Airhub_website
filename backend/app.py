from flask import Flask, request, jsonify
from flask_cors import CORS
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime

app = Flask(__name__)
# Enable CORS for all routes so the React frontend can communicate with it
CORS(app)

import os

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_NAME = os.getenv("DB_NAME", "airhub")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASS = os.getenv("DB_PASS")  # Set this in your system environment

def get_db_connection():
    """Establish a connection to the PostgreSQL database."""
    conn = psycopg2.connect(
        host=DB_HOST,
        database=DB_NAME,
        user=DB_USER,
        password=DB_PASS
    )
    return conn


def ensure_db_schema():
    """
    Best-effort schema alignment for the demo app.
    This prevents runtime errors when tables exist but columns are missing.
    """
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()

        # Users (personal tab)
        cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth DATE;")
        cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS gender VARCHAR(50);")
        cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS nationality VARCHAR(100);")

        # Contact info
        cur.execute("ALTER TABLE contact_info ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(20);")

        # Booking preferences (preferences tab)
        cur.execute("""
            ALTER TABLE booking_preferences
            ADD COLUMN IF NOT EXISTS bed_preference VARCHAR(50)
        """)
        cur.execute("""
            ALTER TABLE booking_preferences
            ADD COLUMN IF NOT EXISTS smoking_preference VARCHAR(50)
        """)
        cur.execute("""
            ALTER TABLE booking_preferences
            ADD COLUMN IF NOT EXISTS floor_preference VARCHAR(50)
        """)
        cur.execute("""
            ALTER TABLE booking_preferences
            ADD COLUMN IF NOT EXISTS view_preference VARCHAR(50)
        """)
        # In case smoking_preference was created earlier as BOOLEAN, normalise to VARCHAR
        cur.execute("""
            ALTER TABLE booking_preferences
            ALTER COLUMN smoking_preference TYPE VARCHAR(50)
            USING smoking_preference::VARCHAR
        """)

        # Loyalty table (create if missing) and columns
        cur.execute("""
            CREATE TABLE IF NOT EXISTS loyalty_membership (
                membership_id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
                program_name VARCHAR(100) DEFAULT 'Airhub Rewards',
                membership_number VARCHAR(100) UNIQUE,
                tier_level VARCHAR(50) DEFAULT 'Silver',
                points_balance INTEGER DEFAULT 0,
                joined_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                corporate_account VARCHAR(100)
            )
        """)
        cur.execute("ALTER TABLE loyalty_membership ADD COLUMN IF NOT EXISTS corporate_account VARCHAR(100);")

        conn.commit()
    finally:
        try:
            if cur:
                cur.close()
        finally:
            if conn:
                conn.close()


# Run schema alignment once on startup (do not crash app if DB is down)
try:
    ensure_db_schema()
except Exception as _e:
    # Avoid crashing the server on startup if the DB isn't ready yet.
    # Requests will still surface DB errors normally.
    print(f"[Airhub] Schema alignment skipped: {_e}")

@app.route('/', methods=['GET'])
def index():
    return jsonify({"message": "Welcome to the Airhub API!"})

# --- Users & Auth API ---

@app.route('/users', methods=['GET'])
def get_users():
    """Retrieve all users."""
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute(
        '''
        SELECT user_id, first_name, last_name, email,
               date_of_birth, gender, nationality, created_at
        FROM users;
        '''
    )
    users = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(users)

@app.route('/users/<int:user_id>', methods=['GET'])
def get_user_profile(user_id):
    """Retrieve profile data for a specific user."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT user_id, first_name, last_name, email,
                   date_of_birth, gender, nationality, created_at, updated_at
            FROM users
            WHERE user_id = %s;
            ''',
            (user_id,)
        )
        user = cur.fetchone()
        cur.close()
        conn.close()
        if user:
            return jsonify(user), 200
        else:
            return jsonify({"error": "User not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/users/<int:user_id>', methods=['PUT'])
def update_user_profile(user_id):
    """Update profile data for a specific user."""
    data = request.json
    
    # Validation
    if not data or not data.get('first_name') or not data.get('last_name') or not data.get('email'):
        return jsonify({"error": "Missing required fields. First name, last name, and email are required."}), 400
        
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        
        # Check if email is already taken by another user
        cur.execute('SELECT user_id FROM users WHERE email = %s AND user_id != %s;', (data['email'], user_id))
        if cur.fetchone():
            return jsonify({"error": "Email is already in use by another account."}), 409
            
        cur.execute(
            '''
            UPDATE users 
            SET first_name   = %s,
                last_name    = %s,
                email        = %s,
                date_of_birth = %s,
                gender        = %s,
                nationality   = %s,
                updated_at    = CURRENT_TIMESTAMP
            WHERE user_id = %s 
            RETURNING user_id, first_name, last_name, email,
                      date_of_birth, gender, nationality,
                      created_at, updated_at;
            ''',
            (
                data['first_name'],
                data['last_name'],
                data['email'],
                data.get('date_of_birth'),
                data.get('gender'),
                data.get('nationality'),
                user_id,
            )
        )
        updated_user = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        
        if updated_user:
            return jsonify(updated_user), 200
        else:
            return jsonify({"error": "User not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/users', methods=['POST'])
def create_user():
    """Create a new user (Signup)."""
    data = request.json
    
    # Validation including 'password'
    required_fields = ['first_name', 'last_name', 'email', 'password']
    if not all(field in data for field in required_fields):
         return jsonify({"error": "Missing required fields"}), 400
         
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # Using simple password insertion for demonstration purposes
        # In a real app, you MUST securely hash the password before saving it.
        cur.execute(
            'INSERT INTO users (first_name, last_name, email, password_hash) VALUES (%s, %s, %s, %s) RETURNING user_id, first_name, last_name, email;',
            (data['first_name'], data['last_name'], data['email'], data['password'])
        )
        new_user = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(new_user), 201
    except psycopg2.IntegrityError:
        return jsonify({"error": "Email already exists"}), 409
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/login', methods=['POST'])
def login():
    """Login endpoint."""
    data = request.json
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"error": "Missing email or password"}), 400
        
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute('SELECT user_id, first_name, last_name, email FROM users WHERE email = %s AND password_hash = %s;', 
                    (data['email'], data['password']))
        user = cur.fetchone()
        cur.close()
        conn.close()
        if user:
            return jsonify(user), 200
        else:
            return jsonify({"error": "Invalid email or password"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Extended Profile API ---

@app.route('/users/<int:user_id>/full-profile', methods=['GET'])
def get_full_profile(user_id):
    """Return an aggregated view of the user's profile, including preferences and history."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Core user record
        cur.execute(
            'SELECT user_id, first_name, last_name, email, created_at FROM users WHERE user_id = %s;',
            (user_id,)
        )
        user = cur.fetchone()
        if not user:
            cur.close()
            conn.close()
            return jsonify({"error": "User not found"}), 404

        # Contact information (latest)
        cur.execute(
            '''
            SELECT contact_id, phone_number, address_line1, address_line2,
                   city, state, country, zip_code, updated_at
            FROM contact_info
            WHERE user_id = %s
            ORDER BY updated_at DESC
            LIMIT 1;
            ''',
            (user_id,)
        )
        contact_info = cur.fetchone()

        # Identification details (latest)
        cur.execute(
            '''
            SELECT identification_id, id_type, id_number, expiry_date, issuing_country, created_at
            FROM identification_detail
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT 1;
            ''',
            (user_id,)
        )
        identification_detail = cur.fetchone()

        # Booking preferences (single row)
        cur.execute(
            '''
            SELECT preference_id, seat_preference, meal_preference,
                   special_assistance, home_airport
            FROM booking_preferences
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        booking_preferences = cur.fetchone()

        # Payment methods (list, no sensitive token usage here)
        cur.execute(
            '''
            SELECT payment_method_id, card_type, last_four_digits,
                   expiry_month, expiry_year, billing_address
            FROM payment_info
            WHERE user_id = %s
            ORDER BY payment_method_id DESC;
            ''',
            (user_id,)
        )
        payment_methods = cur.fetchall()

        # Loyalty membership
        cur.execute(
            '''
            SELECT membership_id, program_name, membership_number,
                   tier_level, points_balance, joined_date
            FROM loyalty_membership
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        loyalty_membership = cur.fetchone()

        # Account settings
        cur.execute(
            '''
            SELECT setting_id, receive_promotions, receive_booking_updates,
                   two_factor_auth_enabled, preferred_currency, preferred_language
            FROM account_settings
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        account_settings = cur.fetchone()

        # Activity: upcoming & past bookings
        now = datetime.utcnow()
        cur.execute(
            '''
            SELECT *
            FROM booking
            WHERE user_id = %s AND departure_date >= %s
            ORDER BY departure_date ASC;
            ''',
            (user_id, now)
        )
        upcoming_bookings = cur.fetchall()

        cur.execute(
            '''
            SELECT *
            FROM booking
            WHERE user_id = %s AND departure_date < %s
            ORDER BY departure_date DESC;
            ''',
            (user_id, now)
        )
        past_bookings = cur.fetchall()

        # Cancellation history
        cur.execute(
            '''
            SELECT ch.cancellation_id, ch.booking_id, ch.cancellation_date,
                   ch.reason, ch.refund_amount, ch.refund_status,
                   b.booking_reference
            FROM cancellation_history ch
            LEFT JOIN booking b ON ch.booking_id = b.booking_id
            WHERE ch.user_id = %s
            ORDER BY ch.cancellation_date DESC;
            ''',
            (user_id,)
        )
        cancellation_history = cur.fetchall()

        cur.close()
        conn.close()

        return jsonify({
            "user": user,
            "contact_info": contact_info,
            "identification_detail": identification_detail,
            "booking_preferences": booking_preferences,
            "payment_methods": payment_methods,
            "loyalty_membership": loyalty_membership,
            "account_settings": account_settings,
            "upcoming_bookings": upcoming_bookings,
            "past_bookings": past_bookings,
            "cancellation_history": cancellation_history
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/contact', methods=['GET'])
def get_contact_info(user_id):
    """Fetch the latest contact information for a user."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT contact_id, user_id, phone_number, alternate_phone,
                   address_line1, address_line2,
                   city, state, country, zip_code, updated_at
            FROM contact_info
            WHERE user_id = %s
            ORDER BY updated_at DESC
            LIMIT 1;
            ''',
            (user_id,)
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        return jsonify(row or {}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/contact-info', methods=['PUT'])
@app.route('/users/<int:user_id>/contact', methods=['PUT'])
def upsert_contact_info(user_id):
    """Create or update the user's contact information."""
    data = request.json or {}

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute('SELECT contact_id FROM contact_info WHERE user_id = %s LIMIT 1;', (user_id,))
        existing = cur.fetchone()

        if existing:
            cur.execute(
                '''
                UPDATE contact_info
                SET phone_number = %s,
                    alternate_phone = %s,
                    address_line1 = %s,
                    address_line2 = %s,
                    city = %s,
                    state = %s,
                    country = %s,
                    zip_code = %s,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = %s
                RETURNING contact_id, user_id, phone_number, alternate_phone,
                          address_line1, address_line2, city, state, country,
                          zip_code, updated_at;
                ''',
                (
                    data.get('phone_number'),
                    data.get('alternate_phone'),
                    data.get('address_line1'),
                    data.get('address_line2'),
                    data.get('city'),
                    data.get('state'),
                    data.get('country'),
                    data.get('zip_code'),
                    user_id,
                )
            )
        else:
            cur.execute(
                '''
                INSERT INTO contact_info
                    (user_id, phone_number, alternate_phone, address_line1, address_line2,
                     city, state, country, zip_code)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING contact_id, user_id, phone_number, alternate_phone,
                          address_line1, address_line2, city, state, country,
                          zip_code, updated_at;
                ''',
                (
                    user_id,
                    data.get('phone_number'),
                    data.get('alternate_phone'),
                    data.get('address_line1'),
                    data.get('address_line2'),
                    data.get('city'),
                    data.get('state'),
                    data.get('country'),
                    data.get('zip_code'),
                )
            )

        contact = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(contact), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/identification', methods=['GET'])
def get_identification_detail(user_id):
    """Fetch the latest identification details for a user."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT identification_id, user_id, id_type, id_number,
                   expiry_date, issuing_country, created_at
            FROM identification_detail
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT 1;
            ''',
            (user_id,)
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        return jsonify(row or {}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/identification', methods=['PUT'])
def upsert_identification_detail(user_id):
    """Create or update the user's primary identification details."""
    data = request.json or {}

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute('SELECT identification_id FROM identification_detail WHERE user_id = %s LIMIT 1;', (user_id,))
        existing = cur.fetchone()

        if existing:
            cur.execute(
                '''
                UPDATE identification_detail
                SET id_type = %s,
                    id_number = %s,
                    expiry_date = %s,
                    issuing_country = %s
                WHERE user_id = %s
                RETURNING identification_id, user_id, id_type, id_number,
                          expiry_date, issuing_country, created_at;
                ''',
                (
                    data.get('id_type'),
                    data.get('id_number'),
                    data.get('expiry_date'),
                    data.get('issuing_country'),
                    user_id,
                )
            )
        else:
            cur.execute(
                '''
                INSERT INTO identification_detail
                    (user_id, id_type, id_number, expiry_date, issuing_country)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING identification_id, user_id, id_type, id_number,
                          expiry_date, issuing_country, created_at;
                ''',
                (
                    user_id,
                    data.get('id_type'),
                    data.get('id_number'),
                    data.get('expiry_date'),
                    data.get('issuing_country'),
                )
            )

        identification = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(identification), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/preferences', methods=['GET'])
def get_booking_preferences(user_id):
    """Fetch booking preferences for a user in the shape the frontend expects."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT preference_id,
                   user_id,
                   seat_preference,
                   bed_preference,
                   smoking_preference,
                   floor_preference,
                   view_preference,
                   meal_preference,
                   special_assistance,
                   home_airport
            FROM booking_preferences
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        if not row:
            return jsonify({}), 200
        mapped = {
            "preference_id": row["preference_id"],
            "user_id": row["user_id"],
            "preferred_room_type": row.get("seat_preference"),
            "bed_preference": row.get("bed_preference"),
            "smoking_preference": row.get("smoking_preference"),
            "floor_preference": row.get("floor_preference"),
            "view_preference": row.get("view_preference"),
            "meal_preference": row.get("meal_preference"),
            "special_assistance": row.get("special_assistance"),
            "home_airport": row.get("home_airport"),
        }
        return jsonify(mapped), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/booking-preferences', methods=['PUT'])
@app.route('/users/<int:user_id>/preferences', methods=['PUT'])
def upsert_booking_preferences(user_id):
    """Create or update the user's booking preferences."""
    data = request.json or {}

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        seat_pref = data.get('seat_preference') or data.get('preferred_room_type')
        bed_pref = data.get('bed_preference')
        smoking_pref = data.get('smoking_preference')
        floor_pref = data.get('floor_preference')
        view_pref = data.get('view_preference')
        meal_pref = data.get('meal_preference')
        special_assistance = data.get('special_assistance', False)
        home_airport = data.get('home_airport')

        cur.execute('SELECT preference_id FROM booking_preferences WHERE user_id = %s LIMIT 1;', (user_id,))
        existing = cur.fetchone()

        if existing:
            cur.execute(
                '''
                UPDATE booking_preferences
                SET seat_preference = %s,
                    bed_preference = %s,
                    smoking_preference = %s,
                    floor_preference = %s,
                    view_preference = %s,
                    meal_preference = %s,
                    special_assistance = %s,
                    home_airport = %s
                WHERE user_id = %s
                RETURNING preference_id, user_id, seat_preference,
                          bed_preference, smoking_preference, floor_preference,
                          view_preference, meal_preference, special_assistance,
                          home_airport;
                ''',
                (
                    seat_pref,
                    bed_pref,
                    smoking_pref,
                    floor_pref,
                    view_pref,
                    meal_pref,
                    special_assistance,
                    home_airport,
                    user_id,
                )
            )
        else:
            cur.execute(
                '''
                INSERT INTO booking_preferences
                    (user_id, seat_preference, bed_preference, smoking_preference,
                     floor_preference, view_preference, meal_preference,
                     special_assistance, home_airport)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING preference_id, user_id, seat_preference,
                          bed_preference, smoking_preference, floor_preference,
                          view_preference, meal_preference, special_assistance,
                          home_airport;
                ''',
                (
                    user_id,
                    seat_pref,
                    bed_pref,
                    smoking_pref,
                    floor_pref,
                    view_pref,
                    meal_pref,
                    special_assistance,
                    home_airport,
                )
            )

        preferences = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()

        # Return data in the same shape the frontend uses
        if not preferences:
            return jsonify({}), 200
        mapped = {
            "preference_id": preferences["preference_id"],
            "user_id": preferences["user_id"],
            "preferred_room_type": preferences.get("seat_preference"),
            "bed_preference": preferences.get("bed_preference"),
            "smoking_preference": preferences.get("smoking_preference"),
            "floor_preference": preferences.get("floor_preference"),
            "view_preference": preferences.get("view_preference"),
            "meal_preference": preferences.get("meal_preference"),
            "special_assistance": preferences.get("special_assistance"),
            "home_airport": preferences.get("home_airport"),
        }
        return jsonify(mapped), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/settings', methods=['GET'])
def get_account_settings(user_id):
    """Fetch account settings for a user."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT setting_id, user_id, receive_promotions,
                   receive_booking_updates, two_factor_auth_enabled,
                   preferred_currency, preferred_language
            FROM account_settings
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        return jsonify(row or {}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/account-settings', methods=['PUT'])
@app.route('/users/<int:user_id>/settings', methods=['PUT'])
def upsert_account_settings(user_id):
    """Create or update the user's notification and localization settings."""
    data = request.json or {}

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute('SELECT setting_id FROM account_settings WHERE user_id = %s LIMIT 1;', (user_id,))
        existing = cur.fetchone()

        if existing:
            cur.execute(
                '''
                UPDATE account_settings
                SET receive_promotions = %s,
                    receive_booking_updates = %s,
                    two_factor_auth_enabled = %s,
                    preferred_currency = %s,
                    preferred_language = %s
                WHERE user_id = %s
                RETURNING setting_id, user_id, receive_promotions,
                          receive_booking_updates, two_factor_auth_enabled,
                          preferred_currency, preferred_language;
                ''',
                (
                    data.get('receive_promotions', True),
                    data.get('receive_booking_updates', True),
                    data.get('two_factor_auth_enabled', False),
                    data.get('preferred_currency', 'USD'),
                    data.get('preferred_language', 'en-US'),
                    user_id,
                )
            )
        else:
            cur.execute(
                '''
                INSERT INTO account_settings
                    (user_id, receive_promotions, receive_booking_updates,
                     two_factor_auth_enabled, preferred_currency, preferred_language)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING setting_id, user_id, receive_promotions,
                          receive_booking_updates, two_factor_auth_enabled,
                          preferred_currency, preferred_language;
                ''',
                (
                    user_id,
                    data.get('receive_promotions', True),
                    data.get('receive_booking_updates', True),
                    data.get('two_factor_auth_enabled', False),
                    data.get('preferred_currency', 'USD'),
                    data.get('preferred_language', 'en-US'),
                )
            )

        settings = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(settings), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Payment API (profile page) ---


@app.route('/users/<int:user_id>/payment', methods=['GET'])
def get_payment_method(user_id):
    """
    Fetch the latest saved payment method for a user.
    Maps the internal payment_token column to preferred_payment_method.
    """
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT payment_method_id, user_id, card_type, last_four_digits,
                   expiry_month, expiry_year, payment_token, billing_address
            FROM payment_info
            WHERE user_id = %s
            ORDER BY payment_method_id DESC
            LIMIT 1;
            ''',
            (user_id,)
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        if not row:
            return jsonify({}), 200

        data = dict(row)
        data["preferred_payment_method"] = row.get("payment_token")
        return jsonify(data), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/payment', methods=['PUT'])
def upsert_payment_method(user_id):
    """
    Create or update the user's primary payment method.
    preferred_payment_method from the frontend is stored in payment_token.
    """
    data = request.json or {}
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute(
            'SELECT payment_method_id FROM payment_info WHERE user_id = %s ORDER BY payment_method_id DESC LIMIT 1;',
            (user_id,)
        )
        existing = cur.fetchone()

        card_type = data.get('card_type')
        last_four = data.get('last_four_digits')
        expiry_month = data.get('expiry_month')
        expiry_year = data.get('expiry_year')
        billing_address = data.get('billing_address')
        payment_token = data.get('preferred_payment_method')

        if existing:
            cur.execute(
                '''
                UPDATE payment_info
                SET card_type = %s,
                    last_four_digits = %s,
                    expiry_month = %s,
                    expiry_year = %s,
                    payment_token = %s,
                    billing_address = %s
                WHERE payment_method_id = %s
                RETURNING payment_method_id, user_id, card_type, last_four_digits,
                          expiry_month, expiry_year, payment_token, billing_address;
                ''',
                (
                    card_type,
                    last_four,
                    expiry_month,
                    expiry_year,
                    payment_token,
                    billing_address,
                    existing["payment_method_id"],
                )
            )
        else:
            cur.execute(
                '''
                INSERT INTO payment_info
                    (user_id, card_type, last_four_digits, expiry_month, expiry_year,
                     payment_token, billing_address)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING payment_method_id, user_id, card_type, last_four_digits,
                          expiry_month, expiry_year, payment_token, billing_address;
                ''',
                (
                    user_id,
                    card_type,
                    last_four,
                    expiry_month,
                    expiry_year,
                    payment_token,
                    billing_address,
                )
            )

        row = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()

        result = dict(row)
        result["preferred_payment_method"] = row.get("payment_token")
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Loyalty API (profile page) ---


@app.route('/users/<int:user_id>/loyalty', methods=['GET'])
def get_loyalty_membership(user_id):
    """Return loyalty membership info for the given user (if any)."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT membership_id, user_id, program_name, membership_number,
                   tier_level, points_balance, joined_date, corporate_account
            FROM loyalty_membership
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        return jsonify(row or {}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/loyalty', methods=['POST'])
def join_loyalty(user_id):
    """
    Create a loyalty membership for the user if one does not already exist.
    Used when the user clicks "Join Airhub Rewards" on the profile page.
    """
    data = request.json or {}
    program_name = data.get('program_name', 'Airhub Rewards')

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # If the user already has a membership, just return it
        cur.execute(
            '''
            SELECT membership_id, user_id, program_name, membership_number,
                   tier_level, points_balance, joined_date, corporate_account
            FROM loyalty_membership
            WHERE user_id = %s
            LIMIT 1;
            ''',
            (user_id,)
        )
        existing = cur.fetchone()
        if existing:
            cur.close()
            conn.close()
            return jsonify(existing), 200

        # Generate a simple membership number
        ts = datetime.utcnow().strftime('%Y%m%d%H%M%S')
        membership_number = data.get('membership_number') or f"AH{user_id}{ts}"

        cur.execute(
            '''
            INSERT INTO loyalty_membership
                (user_id, program_name, membership_number, tier_level, points_balance, corporate_account)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING membership_id, user_id, program_name, membership_number,
                      tier_level, points_balance, joined_date, corporate_account;
            ''',
            (user_id, program_name, membership_number, 'Silver', 0, data.get('corporate_account'))
        )
        row = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(row), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/loyalty', methods=['PUT'])
def update_loyalty_membership(user_id):
    """
    Update loyalty details like membership ID, tier, points and corporate account.
    """
    data = request.json or {}
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute(
            '''
            UPDATE loyalty_membership
            SET membership_number = COALESCE(%s, membership_number),
                tier_level = COALESCE(%s, tier_level),
                points_balance = COALESCE(%s, points_balance),
                corporate_account = %s
            WHERE user_id = %s
            RETURNING membership_id, user_id, program_name, membership_number,
                      tier_level, points_balance, joined_date, corporate_account;
            ''',
            (
                data.get('membership_number'),
                data.get('tier_level'),
                data.get('points_balance'),
                data.get('corporate_account'),
                user_id,
            )
        )
        row = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        if not row:
            return jsonify({"error": "Loyalty membership not found for user."}), 404
        return jsonify(row), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Password API (profile page) ---


@app.route('/users/<int:user_id>/password', methods=['PUT'])
def change_password(user_id):
    """
    Simple password change endpoint used by the profile page.
    NOTE: passwords are stored in plain text for this demo app.
    """
    data = request.json or {}
    current_password = data.get('current_password')
    new_password = data.get('new_password')

    if not current_password or not new_password:
        return jsonify({"error": "Current and new password are required."}), 400

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute('SELECT password_hash FROM users WHERE user_id = %s;', (user_id,))
        row = cur.fetchone()
        if not row:
            cur.close()
            conn.close()
            return jsonify({"error": "User not found."}), 404

        if row['password_hash'] != current_password:
            cur.close()
            conn.close()
            return jsonify({"error": "Current password is incorrect."}), 400

        cur.execute(
            '''
            UPDATE users
            SET password_hash = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = %s
            RETURNING user_id;
            ''',
            (new_password, user_id)
        )
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"message": "Password updated successfully."}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# --- Bookings API ---

@app.route('/bookings', methods=['GET'])
def get_bookings():
    """Retrieve all bookings."""
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM booking;')
    bookings = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(bookings)


@app.route('/users/<int:user_id>/bookings', methods=['GET'])
def get_user_bookings(user_id):
    """Retrieve bookings for a specific user (used on the profile page)."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT *
            FROM booking
            WHERE user_id = %s
            ORDER BY departure_date DESC;
            ''',
            (user_id,)
        )
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(rows), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/bookings', methods=['POST'])
def create_booking():
    """Create a new booking."""
    data = request.json
    
    required_fields = ['user_id', 'booking_reference', 'departure_airport', 'arrival_airport', 'departure_date', 'arrival_date', 'total_amount']
    if not all(field in data for field in required_fields):
         return jsonify({"error": "Missing required booking fields"}), 400
         
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        
        cur.execute(
            '''INSERT INTO booking 
               (user_id, booking_reference, departure_airport, arrival_airport, departure_date, arrival_date, status, total_amount) 
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING *;''',
            (
                data['user_id'], data['booking_reference'], data['departure_airport'], 
                data['arrival_airport'], data['departure_date'], data['arrival_date'], 
                data.get('status', 'CONFIRMED'), data['total_amount']
            )
        )
        new_booking = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(new_booking), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/users/<int:user_id>/cancellations', methods=['GET'])
def get_user_cancellations(user_id):
    """Return cancellation history for a specific user."""
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            '''
            SELECT
                ch.cancellation_id,
                ch.booking_id,
                ch.cancellation_date,
                ch.reason AS cancellation_reason,
                ch.refund_amount,
                ch.refund_status
            FROM cancellation_history ch
            WHERE ch.user_id = %s
            ORDER BY ch.cancellation_date DESC;
            ''',
            (user_id,)
        )
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(rows), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
@app.route('/register', methods=['POST'])
def register():
    data = request.json

    if not data or not all(f in data for f in ['first_name','last_name','email','password']):
        return jsonify({"error": "Missing required fields"}), 400

    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute(
            '''INSERT INTO users (first_name, last_name, email, password_hash)
               VALUES (%s,%s,%s,%s)
               RETURNING user_id, first_name, last_name, email;''',
            (data['first_name'], data['last_name'], data['email'], data['password'])
        )

        new_user = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()

        return jsonify(new_user), 201

    except psycopg2.IntegrityError:
        return jsonify({"error": "Email already exists"}), 409
    except Exception as e:
        return jsonify({"error": str(e)}), 500
if __name__ == '__main__':
    app.run(debug=True)
