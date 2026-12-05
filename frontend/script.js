'use strict';

/* ==================================================
   1. ELEMENT REFERENCES
================================================== */

const $ = id => document.getElementById(id);

const container = $('container');
const themeToggle = $('themeToggle');

const loginForm = $('loginForm');
const registerForm = $('registerForm');
const forgotForm = $('forgotForm');
const resetForm = $('resetForm');

const loginEmail = $('loginEmail');
const loginPassword = $('loginPassword');
const forgotEmail = $('forgotEmail');

const newPassword = $('newPassword');
const confirmPassword = $('confirmPassword');
const passwordError = $('passwordError');

const toast = $('toast');

let toastTimer;

let recoveryEmail = '';
let recoveryToken = '';

let requestPending = false;


const views = {

    login: {
        form: $('signInView'),
        panel: $('loginPanel')
    },

    register: {
        form: $('signUpView'),
        panel: $('registerPanel')
    },

    forgot: {
        form: $('forgotView'),
        panel: $('forgotPanel')
    },

    reset: {
        form: $('resetView'),
        panel: $('resetPanel')
    }

};


/* ==================================================
   2. EMAIL FORMAT VALIDATION
================================================== */

function isValidEmail(email) {

    return (
        email.length <= 254
        && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)
    );

}


/* ==================================================
   3. PASSWORD VISIBILITY
================================================== */

const eyeIcon = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7
                 -3.6 7-10 7-10-7-10-7Z"/>
        <circle cx="12" cy="12" r="3"/>
    </svg>
`;

const eyeOffIcon = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m3 3 18 18
                 M10.6 5.1 12 5
                 c6.4 0 10 7 10 7
                 a16 16 0 0 1-3.1 3.8
                 M6.2 6.2
                 A17 17 0 0 0 2 12
                 s3.6 7 10 7
                 a9 9 0 0 0 4.1-.9
                 M10 10a3 3 0 0 0 4 4"/>
    </svg>
`;


function setPasswordVisibility(button, visible) {

    const input = $(button.dataset.password);

    input.type = visible
        ? 'text'
        : 'password';

    button.innerHTML = visible
        ? eyeOffIcon
        : eyeIcon;

    button.setAttribute(
        'aria-label',
        visible ? 'Hide password' : 'Show password'
    );

    button.setAttribute(
        'aria-pressed',
        String(visible)
    );

}


const passwordButtons = [
    ...document.querySelectorAll('[data-password]')
];


passwordButtons.forEach(button => {

    setPasswordVisibility(button, false);

    button.addEventListener('click', () => {

        const input = $(button.dataset.password);

        setPasswordVisibility(
            button,
            input.type === 'password'
        );

    });

});


function maskPasswords() {

    passwordButtons.forEach(button => {

        setPasswordVisibility(button, false);

    });

}


/* ==================================================
   4. RESET FORM STATE
================================================== */

function clearResetForm() {

    resetForm.reset();

    confirmPassword.setCustomValidity('');

    confirmPassword.removeAttribute(
        'aria-invalid'
    );

    passwordError.textContent = '';

}


function clearRecoveryState() {

    recoveryEmail = '';

    recoveryToken = '';

    $('resetAccount').textContent = '';

}


/* ==================================================
   5. ANIMATED PAGE NAVIGATION
================================================== */

function setView(viewName, force = false) {

    // Prevent accidental navigation while an API
    // request is being processed.

    if (requestPending && !force) {
        return;
    }

    if (!Object.hasOwn(views, viewName)) {
        return;
    }

    const previous = container.dataset.view;

    if (viewName === previous) {
        return;
    }

    // The reset form is available only after
    // the backend returns a local-demo reset token.

    if (
        viewName === 'reset'
        && (!recoveryEmail || !recoveryToken)
    ) {
        return;
    }


    const sameSide =
        (
            previous === 'forgot'
            && viewName === 'reset'
        )
        ||
        (
            previous === 'reset'
            && viewName === 'forgot'
        );


    container.classList.toggle(
        'same-side',
        sameSide
    );


    container.dataset.direction =
        (
            viewName === 'login'
            ||
            (
                previous === 'reset'
                && viewName === 'forgot'
            )
        )
        ? 'backward'
        : 'forward';


    // Prefill email from the login form.

    if (
        viewName === 'forgot'
        && previous === 'login'
    ) {

        forgotEmail.value =
            loginEmail.value.trim();

    }


    // Clear sensitive reset form data when leaving.

    if (previous === 'reset') {

        clearResetForm();

        clearRecoveryState();

    }


    if (viewName === 'login') {

        clearRecoveryState();

        forgotForm.reset();

    }


    maskPasswords();


    if (
        document.activeElement
        && container.contains(
            document.activeElement
        )
    ) {

        document.activeElement.blur();

    }


    container.dataset.view = viewName;


    Object.entries(views).forEach(
        ([name, elements]) => {

            const active = name === viewName;

            elements.form.inert = !active;

            elements.panel.inert = !active;

        }
    );


    views[viewName]
        .form
        .querySelector('h1')
        .focus({
            preventScroll: true
        });

}


document
    .querySelectorAll('[data-view-target]')
    .forEach(button => {

        button.addEventListener('click', () => {

            setView(
                button.dataset.viewTarget
            );

        });

    });


/* ==================================================
   6. LIGHT / DARK MODE
================================================== */

function applyTheme(theme) {

    const dark = theme === 'dark';

    document.body.classList.toggle(
        'dark-mode',
        dark
    );

    themeToggle.setAttribute(
        'aria-pressed',
        String(dark)
    );

    themeToggle.setAttribute(
        'aria-label',
        dark
            ? 'Switch to light mode'
            : 'Switch to dark mode'
    );

}


try {

    const savedTheme =
        localStorage.getItem('theme');

    applyTheme(
        savedTheme === 'dark'
            ? 'dark'
            : 'light'
    );

} catch {

    applyTheme('light');

}


themeToggle.addEventListener('click', () => {

    const theme =
        document.body.classList.contains(
            'dark-mode'
        )
        ? 'light'
        : 'dark';

    applyTheme(theme);

    try {

        localStorage.setItem(
            'theme',
            theme
        );

    } catch {

        // Theme still works without persistence.

    }

});


/* ==================================================
   7. TOAST NOTIFICATION
================================================== */

function showToast(
    title,
    message,
    type = 'success'
) {

    clearTimeout(toastTimer);

    toast.classList.remove(
        'success',
        'info',
        'error'
    );

    toast.classList.add(type);

    $('toastIcon').textContent =
        type === 'error'
            ? '!'
            : type === 'info'
                ? 'ⓘ'
                : '✓';

    $('toastTitle').textContent = title;

    $('toastMessage').textContent = message;

    toast.classList.add('show');

    toastTimer = setTimeout(
        hideToast,
        4000
    );

}


function hideToast() {

    clearTimeout(toastTimer);

    toast.classList.remove('show');

}


$('toastClose').addEventListener(
    'click',
    hideToast
);


/* ==================================================
   8. PASSWORD CONFIRMATION
================================================== */

function validatePasswordMatch() {

    const mismatch = (
        confirmPassword.value !== ''
        &&
        newPassword.value !==
        confirmPassword.value
    );

    const message = mismatch
        ? 'Passwords do not match.'
        : '';

    confirmPassword.setCustomValidity(
        message
    );

    if (mismatch) {

        confirmPassword.setAttribute(
            'aria-invalid',
            'true'
        );

    } else {

        confirmPassword.removeAttribute(
            'aria-invalid'
        );

    }

    passwordError.textContent = message;

    return !mismatch;

}


newPassword.addEventListener(
    'input',
    validatePasswordMatch
);

confirmPassword.addEventListener(
    'input',
    validatePasswordMatch
);


/* ==================================================
   9. SOCIAL LOGIN PLACEHOLDERS
================================================== */

document
    .querySelectorAll('.social-icon')
    .forEach(button => {

        button.addEventListener('click', () => {

            showToast(

                `${button.getAttribute(
                    'aria-label'
                )} Sign In`,

                'Social authentication is not connected yet.',

                'info'

            );

        });

    });


/* ==================================================
   10. KEYBOARD NAVIGATION
================================================== */

document.addEventListener('keydown', event => {

    if (event.key !== 'Escape') {
        return;
    }

    if (requestPending) {
        return;
    }

    if (container.dataset.view === 'reset') {

        setView('forgot');

    } else if (
        container.dataset.view !== 'login'
    ) {

        setView('login');

    } else {

        hideToast();

    }

});


/* ==================================================
   11. EXTERNAL ICON FALLBACK
================================================== */

if (document.fonts) {

    document.fonts
        .load('900 13px "Font Awesome 6 Brands"')
        .then(() => {

            const available = [
                ...document.fonts
            ].some(font => {

                return (
                    font.family.replace(
                        /["']/g,
                        ''
                    ) === 'Font Awesome 6 Brands'
                    &&
                    font.status === 'loaded'
                );

            });

            if (available) {

                document.body.classList.add(
                    'icons-ready'
                );

            }

        })
        .catch(() => {});

}
