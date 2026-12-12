import os
from pathlib import Path
from contextlib import contextmanager

import pymysql
from pymysql.cursors import DictCursor
from dotenv import load_dotenv


# ==================================================
# 1. LOCAL ENVIRONMENT CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(
    dotenv_path=BASE_DIR / ".env",
    override=True
)


# ==================================================
# 2. DATABASE CONFIGURATION
# ==================================================

DB_NAME = "kriptografi_project"

DB_CONFIG = {
    "host": "127.0.0.1",
    "port": int(os.getenv("DB_PORT", "3306")),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "charset": "utf8mb4",
    "cursorclass": DictCursor,
    "connect_timeout": 5,
    "read_timeout": 10,
    "write_timeout": 10,
    "autocommit": False,
}


# ==================================================
# 3. DATABASE CONNECTION
# ==================================================

def get_connection(use_database=True):

    config = DB_CONFIG.copy()

    if use_database:
        config["database"] = DB_NAME

    return pymysql.connect(**config)


# ==================================================
# 4. DATABASE TRANSACTION
# ==================================================

@contextmanager
def transaction(use_database=True):

    connection = get_connection(use_database)

    try:

        with connection.cursor() as cursor:
            yield cursor

        connection.commit()

    except Exception:

        connection.rollback()
        raise

    finally:

        connection.close()


# ==================================================
# 5. AUTOMATIC DATABASE INITIALIZATION
# ==================================================

def initialize_database():

    print(
        f"[DATABASE] Connecting to "
        f"{DB_CONFIG['host']}:{DB_CONFIG['port']}"
    )

    # Create database automatically.

    with transaction(use_database=False) as cursor:

        cursor.execute("""
            CREATE DATABASE IF NOT EXISTS
                kriptografi_project

            CHARACTER SET utf8mb4
            COLLATE utf8mb4_unicode_ci
        """)

    print("[DATABASE] Database is ready.")


    # Create all required tables.

    with transaction() as cursor:

        # ------------------------------------------
        # USERS TABLE
        # ------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (

                id INT UNSIGNED AUTO_INCREMENT,

                name VARCHAR(100) NOT NULL,

                email VARCHAR(254) NOT NULL,

                password_hash VARCHAR(255) NOT NULL,

                auth_version INT UNSIGNED
                    NOT NULL DEFAULT 1,

                created_at TIMESTAMP
                    NOT NULL DEFAULT CURRENT_TIMESTAMP,

                updated_at TIMESTAMP
                    NOT NULL DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP,

                PRIMARY KEY (id),

                UNIQUE KEY uq_users_email (email)

            ) ENGINE=InnoDB
              DEFAULT CHARSET=utf8mb4
              COLLATE=utf8mb4_unicode_ci
        """)


        # ------------------------------------------
        # PASSWORD RESET REQUESTS TABLE
        # ------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS
                password_reset_requests (

                user_id INT UNSIGNED NOT NULL,

                token_hash CHAR(64) NOT NULL,

                expires_at DATETIME NOT NULL,

                created_at TIMESTAMP
                    NOT NULL DEFAULT CURRENT_TIMESTAMP,

                PRIMARY KEY (user_id),

                UNIQUE KEY uq_reset_token (token_hash),

                CONSTRAINT fk_reset_user
                    FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE CASCADE

            ) ENGINE=InnoDB
              DEFAULT CHARSET=utf8mb4
              COLLATE=utf8mb4_unicode_ci
        """)


        # ------------------------------------------
        # ACTIVITY LOGS TABLE
        # ------------------------------------------

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS activity_logs (

                id BIGINT UNSIGNED AUTO_INCREMENT,

                user_id INT UNSIGNED NULL,

                actor_email VARCHAR(254) NULL,

                event_type VARCHAR(64) NOT NULL,

                severity ENUM('INFO', 'WARNING', 'ALERT')
                    NOT NULL DEFAULT 'INFO',

                ip_address VARCHAR(45) NOT NULL,

                user_agent VARCHAR(255) NOT NULL,

                details VARCHAR(500) NOT NULL,

                created_at TIMESTAMP
                    NOT NULL DEFAULT CURRENT_TIMESTAMP,

                PRIMARY KEY (id),

                INDEX idx_activity_created (created_at),

                INDEX idx_activity_user (user_id),

                INDEX idx_activity_severity (severity),

                INDEX idx_activity_ip_time (ip_address, created_at),

                CONSTRAINT fk_activity_user
                    FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE SET NULL

            ) ENGINE=InnoDB
              DEFAULT CHARSET=utf8mb4
              COLLATE=utf8mb4_unicode_ci
        """)

    print("[DATABASE] Table users is ready.")

    print(
        "[DATABASE] Table password_reset_requests "
        "is ready."
    )

    print("[DATABASE] Table activity_logs is ready.")


# ==================================================
# 6. DATABASE HEALTH CHECK
# ==================================================

def check_database():

    with transaction() as cursor:

        cursor.execute("SELECT 1 AS connected")

        result = cursor.fetchone()

    return result["connected"] == 1
