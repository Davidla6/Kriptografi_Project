'use strict';

/* ==================================================
1. AUTHENTICATION ELEMENTS
================================================== */

const sessionBar = $('sessionBar');

const sessionName = $('sessionName');

const logoutButton = $('logoutButton');


/* ==================================================
2. API REQUEST HELPER
================================================== */

async function apiRequest(
    endpoint,
    method = 'GET',
    data = null
) {

    const options = {
        method: method,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
            'Accept': 'application/json'
        }
    };


    if (method !== 'GET') {

        options.headers['Content-Type'] =
            'application/json';

        options.body = JSON.stringify(
            data ?? {}
        );

    }


    let response;


    try {

        response = await fetch(
            `/api/${endpoint}`,
            options
        );

    } catch {

        throw new Error(
            'Unable to connect to the Python backend. '
            + 'Please check Flask and XAMPP.'
        );

    }


    let result;


    try {

        result = await response.json();

    } catch {

        throw new Error(
            'Invalid response from the backend. '
            + 'Make sure the application is opened '
            + 'through Flask.'
        );

    }


    if (!response.ok || !result.success) {

        throw new Error(

            result.message
            || 'The request could not be completed.'

        );

    }


    return result;

}


/* ==================================================
3. REQUEST LOADING STATE
================================================== */

function setRequestState(pending) {

    requestPending = pending;

    container.setAttribute(
        'aria-busy',
        String(pending)
    );


    document.querySelectorAll(

        'form button[type="submit"], '
        + '[data-view-target], '
        + '#logoutButton'

    ).forEach(button => {

        button.disabled = pending;

    });

}


async function runAuth(operation) {

    if (requestPending) {
        return;
    }

    setRequestState(true);


    try {

        await operation();

    } catch (error) {

        maskPasswords();

        showToast(
            'Request Failed',
            error.message,
            'error'
        );

    } finally {

        setRequestState(false);

    }

}


/* ==================================================
4. LOGIN SESSION DISPLAY
================================================== */

function setSession(user) {

    if (!user) {

        sessionBar.hidden = true;

        sessionName.textContent = '';

        return;

    }


    sessionName.textContent =
        `Signed in: ${user.name}`;

    sessionBar.hidden = false;

}


async function restoreSession() {

    await runAuth(async () => {

        const result = await apiRequest(
            'session'
        );

        if (result.user) {
            window.location.href = '/dashboard.html';
            return;
        }

        setSession(null);

    });

}


/* ==================================================
5. REGISTER
================================================== */

registerForm.addEventListener(
    'submit',
    event => {

        event.preventDefault();


        const name =
            $('registerName').value.trim();

        const email =
            $('registerEmail').value.trim();

        const password =
            $('registerPassword').value;


        // Client-side validation

        if (
            !name
            || name.length > 100
            || !isValidEmail(email)
            || password.length < 8
            || password.length > 128
        ) {

            showToast(

                'Invalid Registration',

                'Enter a valid name, email and '
                + 'password of 8 to 128 characters.',

                'error'

            );

            return;

        }


        // Send registration data to Python.

        runAuth(async () => {

            const result = await apiRequest(

                'register',

                'POST',

                {
                    name,
                    email,
                    password
                }

            );


            // Transfer email to the login form.

            loginEmail.value = result.email;

            loginPassword.value = '';


            // Clear registration form.

            registerForm.reset();

            maskPasswords();


            // Return to Login using animation.

            setView('login', true);


            showToast(

                'Registration Successful',

                `Welcome, ${result.name}! `
                + 'Your account has been created.'

            );

        });

    }
);


/* ==================================================
6. LOGIN
================================================== */

loginForm.addEventListener(
    'submit',
    event => {

        event.preventDefault();


        const email =
            loginEmail.value.trim();

        const password =
            loginPassword.value;


        if (!isValidEmail(email)) {

            showToast(

                'Invalid Email',

                'Please enter a valid email address.',

                'error'

            );

            return;

        }


        if (
            !password
            || password.length > 128
        ) {

            showToast(

                'Invalid Password',

                'Please enter a valid password.',

                'error'

            );

            return;

        }


        // Verify credentials through the backend.

        runAuth(async () => {

            const result = await apiRequest(

                'login',

                'POST',

                {
                    email,
                    password
                }

            );


            loginPassword.value = '';

            maskPasswords();


            showToast(

                'Login Successful',

                `Welcome, ${result.user.name}!`

            );

            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 600);

        });

    }
);


/* ==================================================
7. FORGOT PASSWORD
================================================== */

forgotForm.addEventListener(
    'submit',
    event => {

        event.preventDefault();


        const email =
            forgotEmail.value.trim();


        if (!isValidEmail(email)) {

            showToast(

                'Invalid Email',

                'Please enter a valid email address.',

                'error'

            );

            forgotEmail.focus();

            return;

        }


        clearRecoveryState();


        // Check whether the email exists in MariaDB.

        runAuth(async () => {

            const result = await apiRequest(

                'forgot-password',

                'POST',

                {
                    email
                }

            );


            // Store the temporary reset token
            // in JavaScript memory only.

            recoveryEmail = result.email;

            recoveryToken = result.reset_token;


            // Display the registered email.

            $('resetAccount').textContent =
                recoveryEmail;


            clearResetForm();


            // Open Reset Password with animation.

            setView('reset', true);


            showToast(

                'Email Found',

                'Demo account found. '
                + 'You can reset its password.',

                'info'

            );

        });

    }
);


/* ==================================================
8. RESET PASSWORD
================================================== */

resetForm.addEventListener(
    'submit',
    event => {

        event.preventDefault();


        if (
            !recoveryEmail
            || !recoveryToken
            || container.dataset.view !== 'reset'
        ) {

            showToast(

                'Invalid Reset Request',

                'Please start from Forgot Password.',

                'error'

            );

            setView('forgot');

            return;

        }


        const password =
            newPassword.value;

        const confirm =
            confirmPassword.value;


        if (
            password.length < 8
            || password.length > 128
            || confirm.length < 8
            || confirm.length > 128
        ) {

            showToast(

                'Invalid Password',

                'Password must contain '
                + '8 to 128 characters.',

                'error'

            );

            return;

        }


        if (!validatePasswordMatch()) {

            resetForm.reportValidity();

            return;

        }


        // Send the new password and reset token
        // to Python.

        runAuth(async () => {

            await apiRequest(

                'reset-password',

                'POST',

                {
                    reset_token: recoveryToken,
                    password: password,
                    confirm_password: confirm
                }

            );


            // Preserve email before clearing
            // the recovery state.

            loginEmail.value = recoveryEmail;

            loginPassword.value = '';


            // The backend invalidates older sessions.

            setSession(null);


            // Return to Login using animation.
            // setView also clears reset form data.

            setView('login', true);


            showToast(

                'Password Reset Successful',

                'Your password has been updated. '
                + 'Please sign in again.'

            );

        });

    }
);


/* ==================================================
9. LOGOUT
================================================== */

logoutButton.addEventListener(
    'click',
    () => {

        runAuth(async () => {

            await apiRequest(
                'logout',
                'POST',
                {}
            );


            setSession(null);

            loginForm.reset();

            registerForm.reset();

            forgotForm.reset();

            clearResetForm();

            clearRecoveryState();

            maskPasswords();

            setView('login', true);


            showToast(

                'Signed Out',

                'You have signed out successfully.'

            );

        });

    }
);


/* ==================================================
10. INITIAL APPLICATION STATE
================================================== */

restoreSession();