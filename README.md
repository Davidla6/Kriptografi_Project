# Kriptografi Project

## Modern Authentication System V4.1

A local full-stack authentication and user dashboard application using HTML,
CSS, JavaScript, Python Flask, and MariaDB through XAMPP.

This project is designed for educational purposes,
particularly authentication systems, password hashing,
session protection, database integration, and cryptography.

## 1. Features

- User registration
- Login and logout
- Authenticated user dashboard (`dashboard.html`)
- Automatic session protection and redirect
- Duplicate email validation
- Password hashing using Scrypt
- Local demo password recovery
- Password confirmation
- Temporary reset tokens
- Session management
- Animated page transitions
- Dark and light mode (persisted across sessions)
- Automatic database initialization
- Automatic database table creation
- Individual local database configuration

## 2. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python Flask |
| Database | MariaDB / XAMPP |
| Database Connector | PyMySQL |
| Database Management | phpMyAdmin |
| Password Hashing | Werkzeug Scrypt |
| Configuration | Python Dotenv |
| Version Control | Git and GitHub |

## 3. Project Structure

    Kriptografi_Project/
    ├── frontend/
    │   ├── index.html
    │   ├── style.css
    │   ├── script.js
    │   ├── auth.js
    │   ├── dashboard.html
    │   ├── dashboard.css
    │   └── dashboard.js
    ├── app.py
    ├── auth.py
    ├── database.py
    ├── requirements.txt
    ├── .env.example
    ├── .env
    ├── .gitignore
    └── README.md

Note:

- All static assets inside `frontend/` are served via `/assets/...` by Flask.
- The `.env` file is optional for default configurations.
- The `.env` file is not included in GitHub.
- The `.venv` folder is generated locally.
- The `.venv` folder is not included in GitHub.

## 4. Requirements

Before running the application, install:

- Python 3.11 or newer
- XAMPP
- Git
- Visual Studio Code
- Python extension for Visual Studio Code
- Web browser

## 5. First-Time Setup

### 5.1 Pull the Repository

Open the project folder in Visual Studio Code.

Run:

    git pull

For new members, clone the repository first.

### 5.2 Create Virtual Environment

    python -m venv .venv

### 5.3 Activate Virtual Environment

For Windows PowerShell:

    .\.venv\Scripts\Activate.ps1

If PowerShell blocks the activation script:

    Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

Then activate the virtual environment again.

### 5.4 Install Dependencies

    python -m pip install -r requirements.txt

### 5.5 Select Python Interpreter

In Visual Studio Code:

1. Press Ctrl + Shift + P.
2. Search for Python: Select Interpreter.
3. Select the interpreter inside `.venv`.

## 6. XAMPP Configuration

Open XAMPP Control Panel.

Start the following services:

- MySQL: Required for the database connection.
- Apache: Optional, required for phpMyAdmin.

The default database configuration is:

| Parameter | Value |
|---|---|
| Host | 127.0.0.1 |
| Port | 3306 |
| Username | root |
| Password | Empty, if XAMPP default |
| Database | kriptografi_project |

## 7. Custom Database Port Configuration

The default MySQL or MariaDB port is 3306.

However, some members may have a different port,
such as 3307, 3308, or another custom port.

### 7.1 Check Your XAMPP Port

1. Open XAMPP Control Panel.
2. Start MySQL.
3. Look at the Port(s) column.
4. Identify the active MySQL port.

If the port is 3306 and other settings are default,
no additional configuration is required.

If the port is different, follow the next steps.

### 7.2 Create Local Environment File

Copy the `.env.example` file into a new file
named `.env` in the project root directory.

Using Windows PowerShell:

    Copy-Item .env.example .env

Alternatively, create the `.env` file manually
using Visual Studio Code.

### 7.3 Configure Your Local Port

For example, if your MySQL port is 3308,
edit the `.env` file:

    DB_PORT=3308
    DB_USER=root
    DB_PASSWORD=

If your MySQL port is 3307:

    DB_PORT=3307
    DB_USER=root
    DB_PASSWORD=

If you use a custom database account:

    DB_PORT=3306
    DB_USER=your_username
    DB_PASSWORD=your_password

The database user must have permission to
create databases, create tables, and perform
the required data operations.

### 7.4 Configuration Priority

The application reads configuration in
the following order:

1. Local `.env` file.
2. System environment variables.
3. Default application configuration.

Each member can use a different local configuration
without modifying the shared Python source code.

### 7.5 Important Configuration Rules

- Do not change the default port in `database.py`.
- Do not commit the `.env` file to GitHub.
- Do not share personal database passwords.
- Do not upload the `.venv` folder.
- Use `.env.example` as the configuration template.

## 8. Running the Application

### 8.1 Using Terminal

Make sure XAMPP MySQL is running.

Activate the virtual environment:

    .\.venv\Scripts\Activate.ps1

Run:

    python app.py

### 8.2 Using Visual Studio Code Run Button

Alternatively:

1. Open `app.py`.
2. Ensure the `.venv` interpreter is selected.
3. Click the dropdown beside the Run button.
4. Select **Run Python File**.

The application will start automatically.

Do not run `database.py` or `auth.py` directly.

Do not use Code Runner (`Run Code`), Live Server, or Live Preview to run
the full-stack application.

### 8.3 Open the Application

    http://127.0.0.1:5000

After signing in successfully, you will be automatically
redirected to the User Dashboard (`http://127.0.0.1:5000/dashboard.html`).

### 8.4 Stop the Application

Press `Ctrl + C` in the Python terminal.

## 9. Automatic Database Initialization

When `app.py` is executed, the application will:

1. Read the local database configuration.
2. Connect to the XAMPP database server.
3. Create the database if it does not exist.
4. Create all required tables if they do not exist.
5. Check the database connection.
6. Start the Flask web server.

The automatically generated database is:

    kriptografi_project

The automatically generated tables are:

    users
    password_reset_requests

Existing database records will be preserved.

No manual SQL import is required.

Each project member has an independent
local database on their own computer.

## 10. System URLs

| Service | URL |
|---|---|
| Login & Registration Page | http://127.0.0.1:5000 |
| User Dashboard (Protected) | http://127.0.0.1:5000/dashboard.html |
| Backend Health Check | http://127.0.0.1:5000/api/health |
| phpMyAdmin | http://localhost/phpmyadmin/ |

If Apache or phpMyAdmin uses a custom configuration,
adjust its URL or database settings accordingly.

## 11. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | System health check |
| POST | /api/register | Register account |
| POST | /api/login | Authenticate user |
| POST | /api/forgot-password | Find demo account |
| POST | /api/reset-password | Reset password |
| GET | /api/session | Check active session |
| POST | /api/logout | End current session |

## 12. Daily Development Workflow

After completing the first-time setup:

1. Pull the latest changes:

       git pull

2. If `requirements.txt` has changed:

       python -m pip install -r requirements.txt

3. Start MySQL in XAMPP.

4. Open `app.py` in Visual Studio Code.

5. Select **Run Python File**.

6. Open the application:

       http://127.0.0.1:5000

There is no need to manually create the database
or import database tables.

## 13. Troubleshooting

### 13.1 MySQL Connection Error 2003

Example:

    Can't connect to MySQL server
    [WinError 10061]

Possible causes:

- MySQL is not running.
- Incorrect database port.
- Incorrect database host.

Solutions:

1. Open XAMPP Control Panel.
2. Start MySQL.
3. Check the active MySQL port.
4. Create or edit the `.env` file.
5. Set `DB_PORT` to the correct value.
6. Restart the Python application.

For example:

    DB_PORT=3308

### 13.2 Access Denied Error 1045

Check the database username and password
inside your local `.env` file.

    DB_USER=root
    DB_PASSWORD=

Use the credentials configured on your device.

### 13.3 Missing Python Module or `NameError`

Example:

    ModuleNotFoundError

or

    NameError: name 'pymysql' is not defined

Causes & Solutions:

- Make sure you run `app.py` using **Run Python File** (not Code Runner on highlighted text).
- Activate the virtual environment and run:

      python -m pip install -r requirements.txt

- Make sure Visual Studio Code uses the correct `.venv` Python interpreter.

### 13.4 Flask Port Already in Use

Stop any previous Flask server process
using port 5000 before running `app.py` again.

### 13.5 Website Cannot Connect to Backend

Make sure the application is accessed from:

    http://127.0.0.1:5000

Do not use Live Server or Live Preview.

### 13.6 Dashboard Redirects Back to Login

If opening `/dashboard.html` automatically redirects you to `/`:

- Your session has expired (default timeout is 30 minutes) or you are not logged in.
- Restarting `app.py` generates a new `SECRET_KEY`, which invalidates previous session cookies—simply sign in again.

### 13.7 Database Not Visible in phpMyAdmin

1. Make sure Apache and MySQL are running.
2. Make sure `app.py` initialized the database.
3. Refresh phpMyAdmin.
4. Check whether phpMyAdmin is connected
   to the correct MySQL instance and port.

### 13.8 Configuration Changes Not Applied

After modifying the `.env` file:

1. Stop the running Python application.
2. Save the `.env` file.
3. Run `app.py` again.

Environment configuration is loaded at startup.

## 14. Security Notice

This project is intended for local educational
purposes and dummy accounts only.

Passwords are stored using Scrypt hashing,
not plaintext.

Password recovery intentionally does not verify
ownership of the registered email.

This simplified recovery mechanism is insecure
for real accounts and production environments.

Do not expose the application publicly.

Do not upload local credentials, database backups,
real user data, or environment files to GitHub.

## 15. Design Credits

The original animated login interface was
inspired by AsmrProg's Modern Login project:

https://github.com/AsmrProg-YT/Modern-Login

## 16. ECDSA Algorithm Foundation

This project includes an independent demonstration
of passwordless authentication using the Elliptic
Curve Digital Signature Algorithm (ECDSA).

This module is developed for Case Study No. 5
and Assignment 4 of the Cryptography course.

### 16.1 Cryptographic Specifications

| Component | Specification |
|---|---|
| Digital Signature Algorithm | ECDSA |
| Elliptic Curve | NIST P-256 / secp256r1 |
| Hash Algorithm | SHA-256 |
| Challenge Nonce | 256 bits |
| Challenge Expiration | 60 seconds |
| Challenge Usage | Single attempt |
| Python Library | cryptography |

### 16.2 Installation

Activate the virtual environment:

    .\.venv\Scripts\Activate.ps1

Install the required dependencies:

    python -m pip install -r requirements.txt

### 16.3 Running the Algorithm Demo

Run the following command (can be done on terminal):

    python ecdsa_demo.py

Alternatively, open ecdsa_demo.py in Visual Studio
Code and select Run Python File.

XAMPP and the Flask server are not required
to execute this demonstration.

### 16.4 Authentication Workflow

1. Generate an ECDSA private and public key pair.
2. Generate a random server challenge.
3. Sign the challenge using the private key.
4. Verify the signature using the public key.
5. Accept or reject the authentication request.

### 16.5 Automated Testing Scenarios

| Scenario | Expected Result |
|---|---|
| Valid signature | Access Granted |
| Replay attack | Access Denied |
| Incorrect private key | Access Denied |
| Modified challenge | Access Denied |
| Expired challenge | Access Denied |

Expected summary:

    Total: 5/5 tests passed

### 16.6 Development Scope

The ECDSA demonstration operates independently
from the existing authentication website.

The existing password-based login, dashboard,
database, and Scrypt hashing features remain
unchanged.

Full passwordless authentication integration
will be implemented in a subsequent phase.

This demonstration simulates client and server
operations within a single Python process.

It is intended for educational purposes and
is not a production authentication protocol.
