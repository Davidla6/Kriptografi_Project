import secrets

from datetime import timedelta

import pymysql

from flask import Flask, jsonify, request

from database import (
    initialize_database,
    check_database
)

from auth import auth_api, log_activity


# ==================================================
# 1. FLASK APPLICATION
# ==================================================

app = Flask(
    __name__,
    static_folder="frontend",
    static_url_path="/assets"
)


# ==================================================
# 2. APPLICATION CONFIGURATION
# ==================================================

app.config.update(

    # New secret each time the local app starts.
    SECRET_KEY=secrets.token_hex(32),

    SESSION_COOKIE_NAME="kriptografi_session",

    SESSION_COOKIE_HTTPONLY=True,

    SESSION_COOKIE_SAMESITE="Strict",

    # Local HTTP only. Production requires HTTPS.
    SESSION_COOKIE_SECURE=False,

    PERMANENT_SESSION_LIFETIME=timedelta(
        minutes=30
    ),

    SESSION_REFRESH_EACH_REQUEST=False,

    MAX_CONTENT_LENGTH=16 * 1024,

    TRUSTED_HOSTS=[
        "127.0.0.1",
        "localhost"
    ]
)


# ==================================================
# 3. REGISTER AUTHENTICATION API
# ==================================================

app.register_blueprint(auth_api)


# ==================================================
# 4. LOCAL DEMO SAFETY
# ==================================================

@app.before_request
def restrict_access():

    # This application is intended only for local
    # testing with dummy accounts.

    if request.remote_addr not in (
        "127.0.0.1",
        "::1"
    ):
        log_activity(
            "SUSPICIOUS_REQUEST",
            f"Akses non-lokal diblokir dari {request.remote_addr} ke {request.path}.",
            severity="ALERT"
        )

        return jsonify({
            "success": False,
            "message": "Local access only."
        }), 403


    if request.path.startswith("/api/"):

        if request.method == "POST":

            origin = request.headers.get("Origin")

            expected_origin = request.host_url.rstrip(
                "/"
            )

            if origin and origin != expected_origin:
                log_activity(
                    "SUSPICIOUS_REQUEST",
                    f"Origin tidak valid ({origin}) diblokir pada {request.path}.",
                    severity="ALERT"
                )

                return jsonify({
                    "success": False,
                    "message": "Invalid request origin."
                }), 403

            if not request.is_json:

                return jsonify({
                    "success": False,
                    "message": "JSON request required."
                }), 415


# ==================================================
# 5. FRONTEND ROUTE
# ==================================================

@app.get("/")
def index():

    return app.send_static_file("index.html")


@app.get("/dashboard.html")
def dashboard():

    return app.send_static_file("dashboard.html")


# ==================================================
# 6. SYSTEM HEALTH CHECK
# ==================================================

@app.get("/api/health")
def health():

    return jsonify({
        "success": True,
        "backend": "online",
        "database": (
            "connected"
            if check_database()
            else "disconnected"
        )
    })


# ==================================================
# 7. ERROR HANDLING
# ==================================================

@app.errorhandler(pymysql.err.MySQLError)
def database_error(error):

    app.logger.error(
        "Database error code: %s",
        error.args[0] if error.args else "unknown"
    )

    return jsonify({
        "success": False,
        "message": (
            "Database operation failed. "
            "Please check the local XAMPP service."
        )
    }), 503


@app.errorhandler(413)
def request_too_large(error):

    return jsonify({
        "success": False,
        "message": "Request is too large."
    }), 413


@app.errorhandler(500)
def internal_error(error):

    return jsonify({
        "success": False,
        "message": "An internal server error occurred."
    }), 500


@app.after_request
def set_response_headers(response):

    if request.path.startswith("/api/"):

        response.headers["Cache-Control"] = "no-store"

    response.headers[
        "X-Content-Type-Options"
    ] = "nosniff"

    return response


# ==================================================
# 8. APPLICATION STARTUP
# ==================================================

if __name__ == "__main__":

    print("=" * 55)

    print("  KRIPTOGRAFI PROJECT")

    print("  Modern Authentication System V4.0")

    print("  Local Development Only")

    print("=" * 55)

    try:

        print("[SYSTEM] Initializing database...")

        initialize_database()

        if not check_database():

            raise RuntimeError(
                "Database connection check failed."
            )

        print("[SYSTEM] Database connection successful.")

    except (
        pymysql.err.MySQLError,
        RuntimeError
    ) as error:

        print("[ERROR] Unable to initialize database.")

        print(f"[DETAIL] {error}")

        print(
            "[SOLUTION] Start MySQL in XAMPP and "
            "verify the database configuration."
        )

        raise SystemExit(1)


    print("[SYSTEM] Starting Flask server.")

    print("[URL] http://127.0.0.1:5000")

    print("=" * 55)

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False,
        use_reloader=False
    )