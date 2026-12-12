import hashlib
import re
import secrets
import time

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


def get_authenticated_user(include_hash=False):

    user_id = session.get("user_id")
    auth_version = session.get("auth_version")

    if not user_id:
        return None

    columns = (
        "id, name, email, password_hash, auth_version, updated_at"
        if include_hash
        else "id, name, email, auth_version"
    )

    with transaction() as cursor:
        cursor.execute(f"""
            SELECT {columns}
            FROM users
            WHERE id = %s
            LIMIT 1
        """, (user_id,))
        user = cursor.fetchone()

    if not user or user["auth_version"] != auth_version:
        session.clear()
        return None

    return user


def parse_hash_metadata(password_hash):

    parts = password_hash.split("$", 2)
    header = parts[0] if len(parts) > 0 else "unknown"
    salt = parts[1] if len(parts) > 1 else ""
    digest = parts[2] if len(parts) > 2 else ""

    header_parts = header.split(":")
    method = header_parts[0] if header_parts else "unknown"
    params = {}

    if method == "scrypt" and len(header_parts) >= 4:
        params = {
            "n": header_parts[1],
            "r": header_parts[2],
            "p": header_parts[3]
        }

    salt_preview = (
        f"{salt[:4]}... ({len(salt)} char)"
        if len(salt) >= 4
        else f"{len(salt)} char"
    )
    digest_preview = (
        f"{digest[:10]}...{digest[-6:]}"
        if len(digest) > 16
        else digest
    )

    return {
        "algorithm": method.upper(),
        "method_header": header,
        "params": params,
        "salt_length": len(salt),
        "digest_length": len(digest),
        "salt_preview": salt_preview,
        "masked_hash": f"{header}${salt[:4]}...${digest_preview}"
    }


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


# ==================================================
# 9. HASH SECURITY & DIAGNOSTICS
# ==================================================

@auth_api.get("/hash-info")
def hash_info():

    user = get_authenticated_user(include_hash=True)

    if not user:
        return failure(
            "Authentication required.",
            401
        )

    metadata = parse_hash_metadata(user["password_hash"])
    updated_at = user.get("updated_at")
    metadata["updated_at"] = (
        updated_at.isoformat() if updated_at else None
    )

    return success(
        "Hash metadata loaded.",
        hash_info=metadata
    )


@auth_api.post("/verify-password")
def verify_password():

    user = get_authenticated_user(include_hash=True)

    if not user:
        return failure(
            "Authentication required.",
            401
        )

    data = get_payload()
    password = get_string(data, "password")

    if not password or len(password) > 128:
        return failure(
            "Password harus diisi (maksimal 128 karakter)."
        )

    start = time.perf_counter()
    is_valid = check_password_hash(
        user["password_hash"],
        password
    )
    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)

    return success(
        "Password cocok dengan hash tersimpan."
        if is_valid
        else "Password tidak cocok dengan hash tersimpan.",
        valid=is_valid,
        elapsed_ms=elapsed_ms
    )


@auth_api.post("/hash-demo")
def hash_demo():

    user = get_authenticated_user(include_hash=False)

    if not user:
        return failure(
            "Authentication required.",
            401
        )

    data = get_payload()
    sample = get_string(data, "sample")

    if not sample or len(sample) > 128:
        return failure(
            "Teks simulasi harus 1 sampai 128 karakter."
        )

    start_scrypt = time.perf_counter()
    scrypt_hash = generate_password_hash(
        sample,
        method="scrypt"
    )
    scrypt_ms = round((time.perf_counter() - start_scrypt) * 1000, 2)

    start_sha = time.perf_counter()
    sha256_hash = hashlib.sha256(
        sample.encode("utf-8")
    ).hexdigest()
    sha256_ms = round((time.perf_counter() - start_sha) * 1000, 3)

    return success(
        "Simulasi hash berhasil dibuat.",
        scrypt_hash=scrypt_hash,
        scrypt_ms=scrypt_ms,
        sha256_hash=sha256_hash,
        sha256_ms=sha256_ms
    )


@auth_api.post("/change-password")
def change_password():

    user = get_authenticated_user(include_hash=True)

    if not user:
        return failure(
            "Authentication required.",
            401
        )

    data = get_payload()
    current_password = get_string(data, "current_password")
    new_password = get_string(data, "new_password")
    confirm_password = get_string(data, "confirm_password")

    if not current_password or not check_password_hash(
        user["password_hash"],
        current_password
    ):
        return failure(
            "Password saat ini salah.",
            401
        )

    if not valid_password(new_password):
        return failure(
            "Password baru harus 8 sampai 128 karakter."
        )

    if new_password != confirm_password:
        return failure(
            "Konfirmasi password baru tidak cocok."
        )

    if current_password == new_password:
        return failure(
            "Password baru harus berbeda dari password saat ini."
        )

    new_hash = generate_password_hash(
        new_password,
        method="scrypt"
    )

    with transaction() as cursor:
        cursor.execute("""
            UPDATE users
            SET
                password_hash = %s,
                auth_version = auth_version + 1
            WHERE id = %s
        """, (new_hash, user["id"]))

        cursor.execute("""
            SELECT auth_version
            FROM users
            WHERE id = %s
            LIMIT 1
        """, (user["id"],))
        updated = cursor.fetchone()

    if updated:
        session["auth_version"] = updated["auth_version"]

    return success(
        "Password berhasil diperbarui dengan salt & hash Scrypt baru."
    )
