import hashlib
import re
import secrets

import pymysql

from flask import Blueprint, jsonify, request, session

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from database import transaction


# ==================================================
# 1. AUTHENTICATION BLUEPRINT
# ==================================================

auth_api = Blueprint(
    "auth",
    __name__,
    url_prefix="/api"
)

EMAIL_PATTERN = re.compile(
    r"^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$"
)


# ==================================================
# 2. HELPER FUNCTIONS
# ==================================================

def get_payload():

    data = request.get_json(silent=True)

    return data if isinstance(data, dict) else {}


def get_string(data, key):

    value = data.get(key)

    return value if isinstance(value, str) else ""


def valid_email(email):

    return (
        len(email) <= 254
        and EMAIL_PATTERN.fullmatch(email) is not None
    )


def valid_password(password):

    return 8 <= len(password) <= 128


def success(message, **data):

    return jsonify({
        "success": True,
        "message": message,
        **data
    })


def failure(message, status=400):

    return jsonify({
        "success": False,
        "message": message
    }), status


def hash_token(token):

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


# ==================================================
# 3. REGISTER
# ==================================================

@auth_api.post("/register")
def register():

    data = get_payload()

    name = get_string(data, "name").strip()

    email = get_string(
        data, "email"
    ).strip().lower()

    password = get_string(data, "password")


    # Server-side validation

    if not name or len(name) > 100:

        return failure(
            "Name must contain 1 to 100 characters."
        )

    if not valid_email(email):

        return failure(
            "Please enter a valid email address."
        )

    if not valid_password(password):

        return failure(
            "Password must contain 8 to 128 characters."
        )


    # Secure password hashing

    password_hash = generate_password_hash(
        password,
        method="scrypt"
    )


    # Save the account

    try:

        with transaction() as cursor:

            cursor.execute("""
                INSERT INTO users (
                    name,
                    email,
                    password_hash
                )
                VALUES (%s, %s, %s)
            """, (
                name,
                email,
                password_hash
            ))

    except pymysql.err.IntegrityError as error:

        if error.args[0] == 1062:

            return failure(
                "This email is already registered.",
                409
            )

        raise


    return success(
        "Account created successfully.",
        name=name,
        email=email
    ), 201


# ==================================================
# 4. LOGIN
# ==================================================

@auth_api.post("/login")
def login():

    data = get_payload()

    email = get_string(
        data, "email"
    ).strip().lower()

    password = get_string(data, "password")


    if not valid_email(email):

        return failure(
            "Please enter a valid email address."
        )

    if not password or len(password) > 128:

        return failure(
            "Please enter a valid password."
        )


    # Search for the registered user

    with transaction() as cursor:

        cursor.execute("""
            SELECT
                id,
                name,
                email,
                password_hash,
                auth_version

            FROM users

            WHERE email = %s

            LIMIT 1
        """, (email,))

        user = cursor.fetchone()


    # Verify the password against the stored hash

    if not user or not check_password_hash(
        user["password_hash"],
        password
    ):

        return failure(
            "Incorrect email or password.",
            401
        )


    # Create a login session

    session.clear()

    session.permanent = True

    session["user_id"] = user["id"]

    session["auth_version"] = user["auth_version"]


    return success(
        "Login successful.",
        user={
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        }
    )


# ==================================================
# 5. FORGOT PASSWORD
# ==================================================

@auth_api.post("/forgot-password")
def forgot_password():

    data = get_payload()

    email = get_string(
        data, "email"
    ).strip().lower()


    if not valid_email(email):

        return failure(
            "Please enter a valid email address."
        )


    # Generate a temporary random reset token

    reset_token = secrets.token_urlsafe(32)

    token_hash = hash_token(reset_token)


    with transaction() as cursor:

        # Check whether the dummy account exists

        cursor.execute("""
            SELECT id, email

            FROM users

            WHERE email = %s

            LIMIT 1
        """, (email,))

        user = cursor.fetchone()


        if not user:

            return failure(
                "Email is not registered.",
                404
            )


        # Store only the hashed reset token.
        # A new request replaces an older request.

        cursor.execute("""
            INSERT INTO password_reset_requests (
                user_id,
                token_hash,
                expires_at
            )

            VALUES (
                %s,
                %s,
                DATE_ADD(
                    UTC_TIMESTAMP(),
                    INTERVAL 5 MINUTE
                )
            )

            ON DUPLICATE KEY UPDATE

                token_hash = VALUES(token_hash),

                expires_at = VALUES(expires_at),

                created_at = CURRENT_TIMESTAMP
        """, (
            user["id"],
            token_hash
        ))


    # LOCAL DEMO ONLY:
    # Returning this token directly does not prove
    # ownership of the registered email.

    return success(
        "Registered demo email found.",
        email=user["email"],
        reset_token=reset_token
    )


# ==================================================
# 6. RESET PASSWORD
# ==================================================

@auth_api.post("/reset-password")
def reset_password():

    data = get_payload()

    token = get_string(data, "reset_token")

    password = get_string(data, "password")

    confirm_password = get_string(
        data, "confirm_password"
    )


    # Validate reset token format

    if not re.fullmatch(
        r"[A-Za-z0-9_-]{43}",
        token
    ):

        return failure(
            "Invalid reset request. Please start again."
        )


    # Validate the new password

    if not valid_password(password):

        return failure(
            "Password must contain 8 to 128 characters."
        )

    if password != confirm_password:

        return failure(
            "Passwords do not match."
        )


    token_hash = hash_token(token)

    new_password_hash = generate_password_hash(
        password,
        method="scrypt"
    )


    with transaction() as cursor:

        # Check token validity and expiration.
        # Lock the row to prevent double consumption.

        cursor.execute("""
            SELECT user_id

            FROM password_reset_requests

            WHERE token_hash = %s

            AND expires_at > UTC_TIMESTAMP()

            FOR UPDATE
        """, (token_hash,))

        reset_request = cursor.fetchone()


        if not reset_request:

            return failure(
                "Reset request expired or invalid. "
                "Please start again.",
                400
            )


        # Update the password and invalidate
        # previously authenticated sessions.

        cursor.execute("""
            UPDATE users

            SET
                password_hash = %s,
                auth_version = auth_version + 1

            WHERE id = %s
        """, (
            new_password_hash,
            reset_request["user_id"]
        ))


        # Delete the token after successful use.

        cursor.execute("""
            DELETE FROM password_reset_requests

            WHERE user_id = %s
        """, (
            reset_request["user_id"],
        ))


    # End the current browser session.

    session.clear()


    return success(
        "Password updated successfully."
    )


# ==================================================
# 7. CHECK LOGIN SESSION
# ==================================================

@auth_api.get("/session")
def check_session():

    user_id = session.get("user_id")

    auth_version = session.get("auth_version")


    if not user_id:

        return success(
            "No active session.",
            user=None
        )


    with transaction() as cursor:

        cursor.execute("""
            SELECT
                id,
                name,
                email,
                auth_version

            FROM users

            WHERE id = %s

            LIMIT 1
        """, (user_id,))

        user = cursor.fetchone()


    if (
        not user
        or user["auth_version"] != auth_version
    ):

        session.clear()

        return success(
            "Session expired.",
            user=None
        )


    return success(
        "Session is active.",
        user={
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        }
    )


# ==================================================
# 8. LOGOUT
# ==================================================

@auth_api.post("/logout")
def logout():

    session.clear()

    return success(
        "You have signed out successfully."
    )
