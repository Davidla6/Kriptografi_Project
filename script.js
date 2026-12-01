
/* ==================================================
   1. ELEMENT REFERENCES
================================================== */

const container = document.getElementById('container');

const themeToggle = document.getElementById('themeToggle');

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const forgotForm = document.getElementById('forgotForm');

const loginEmail = document.getElementById('loginEmail');
const loginPassword = document.getElementById('loginPassword');

const registerName = document.getElementById('registerName');
const registerEmail = document.getElementById('registerEmail');

const forgotEmail = document.getElementById('forgotEmail');

const toast = document.getElementById('toast');
const toastIcon = document.getElementById('toastIcon');
const toastTitle = document.getElementById('toastTitle');
const toastMessage = document.getElementById('toastMessage');
const toastClose = document.getElementById('toastClose');

let toastTimer;


/* ==================================================
   2. AUTHENTICATION VIEW REFERENCES
================================================== */

const views = {

    login: {
        form: document.getElementById('signInView'),
        panel: document.getElementById('loginPanel')
    },

    register: {
        form: document.getElementById('signUpView'),
        panel: document.getElementById('registerPanel')
    },

    forgot: {
        form: document.getElementById('forgotView'),
        panel: document.getElementById('forgotPanel')
    }

};


/* ==================================================
   3. ANIMATED PAGE NAVIGATION
================================================== */

function setView(viewName) {

    // Prevent invalid page navigation
    if (!Object.hasOwn(views, viewName)) {
        return;
    }

    // Prefill the email in Forgot Password
    if (viewName === 'forgot' && loginEmail.value.trim()) {

        forgotEmail.value = loginEmail.value.trim();

    }

    // Change the current view
    // CSS automatically handles the animation
    container.dataset.view = viewName;

    // Disable inactive forms and panels
    Object.entries(views).forEach(([name, elements]) => {

        const isActive = name === viewName;

        elements.form.inert = !isActive;
        elements.panel.inert = !isActive;

    });

}


/* ==================================================
   4. NAVIGATION BUTTON EVENTS
================================================== */

document
    .querySelectorAll('[data-view-target]')
    .forEach(button => {

        button.addEventListener('click', () => {

            const targetView = button.dataset.viewTarget;

            setView(targetView);

        });

    });


/* ==================================================
   5. DARK AND LIGHT MODE
================================================== */

function applyTheme(theme) {

    const isDarkMode = theme === 'dark';

    document.body.classList.toggle(
        'dark-mode',
        isDarkMode
    );

    themeToggle.setAttribute(
        'aria-pressed',
        String(isDarkMode)
    );

    themeToggle.setAttribute(
        'aria-label',
        isDarkMode
            ? 'Switch to light mode'
            : 'Switch to dark mode'
    );

}


/* ==================================================
   6. LOAD SAVED THEME
================================================== */

function loadTheme() {

    let savedTheme = 'light';

    try {

        const storedTheme = localStorage.getItem('theme');

        if (storedTheme === 'dark' || storedTheme === 'light') {

            savedTheme = storedTheme;

        }

    } catch (error) {

        // Keep Light Mode if localStorage is unavailable
        console.warn('Theme storage is unavailable.');

    }

    applyTheme(savedTheme);

}

loadTheme();


/* ==================================================
   7. THEME TOGGLE EVENT
================================================== */

themeToggle.addEventListener('click', () => {

    const isCurrentlyDark =
        document.body.classList.contains('dark-mode');

    const nextTheme = isCurrentlyDark
        ? 'light'
        : 'dark';

    applyTheme(nextTheme);

    try {

        localStorage.setItem('theme', nextTheme);

    } catch (error) {

        console.warn('Unable to save theme preference.');

    }

});


/* ==================================================
   8. TOAST NOTIFICATION SYSTEM
================================================== */

function showToast(title, message, type = 'success') {

    // Stop the previous notification timer
    clearTimeout(toastTimer);

    toast.classList.remove('success', 'info', 'error');

    const icons = {

        success: 'fa-solid fa-circle-check',

        info: 'fa-solid fa-circle-info',

        error: 'fa-solid fa-circle-exclamation'

    };

    const toastType = Object.hasOwn(icons, type)
        ? type
        : 'info';

    toast.classList.add(toastType);

    toastIcon.className = icons[toastType];

    toastTitle.textContent = title;

    toastMessage.textContent = message;

    // Display the notification
    toast.classList.add('show');

    // Automatically close after 4 seconds
    toastTimer = setTimeout(() => {

        hideToast();

    }, 4000);

}


function hideToast() {

    clearTimeout(toastTimer);

    toast.classList.remove('show');

}


toastClose.addEventListener('click', hideToast);


/* ==================================================
   9. LOGIN FORM SIMULATION
================================================== */

loginForm.addEventListener('submit', event => {

    // Prevent page reload
    event.preventDefault();

    const email = loginEmail.value.trim();

    const password = loginPassword.value;

    // Additional validation
    if (!email || !password) {

        showToast(
            'Incomplete Form',
            'Please enter your email and password.',
            'error'
        );

        return;

    }

    // Login simulation only
    showToast(
        'Login Simulation',
        'Your form has been submitted. Authentication is not connected yet.',
        'info'
    );

    // Clear the password for privacy
    loginPassword.value = '';

});


/* ==================================================
   10. REGISTER FORM SIMULATION
================================================== */

registerForm.addEventListener('submit', event => {

    // Prevent page reload
    event.preventDefault();

    const name = registerName.value.trim();

    const email = registerEmail.value.trim();

    const password =
        document.getElementById('registerPassword').value;

    // Validate the form
    if (!name || !email || !password) {

        showToast(
            'Incomplete Form',
            'Please complete all registration fields.',
            'error'
        );

        return;

    }

    if (password.length < 8) {

        showToast(
            'Invalid Password',
            'Your password must contain at least 8 characters.',
            'error'
        );

        return;

    }

    // Transfer the registered email to Login
    loginEmail.value = email;

    loginPassword.value = '';

    // Clear the registration form
    registerForm.reset();

    // Return to Login using the sliding animation
    setView('login');

    // Display simulation notification
    showToast(
        'Registration Simulation Complete',
        `Welcome, ${name}! Your registration form has been submitted.`,
        'success'
    );

});


/* ==================================================
   11. FORGOT PASSWORD SIMULATION
================================================== */

forgotForm.addEventListener('submit', event => {

    // Prevent page reload
    event.preventDefault();

    const email = forgotEmail.value.trim();

    if (!email) {

        showToast(
            'Email Required',
            'Please enter your registered email address.',
            'error'
        );

        return;

    }

    // Preserve the email on the Login page
    loginEmail.value = email;

    loginPassword.value = '';

    // Clear the Forgot Password form
    forgotForm.reset();

    // Return to Login with the reverse animation
    setView('login');

    // Simulated password reset notification
    showToast(
        'Password Reset Simulation',
        `Reset request simulated for ${email}. No actual email was sent.`,
        'success'
    );

});


/* ==================================================
   12. SOCIAL LOGIN SIMULATION
================================================== */

document
    .querySelectorAll('.social-icon')
    .forEach(button => {

        button.addEventListener('click', () => {

            const provider =
                button.getAttribute('aria-label');

            showToast(
                `${provider} Sign In`,
                'Social authentication is not connected yet.',
                'info'
            );

        });

    });


/* ==================================================
   13. KEYBOARD NAVIGATION
================================================== */

document.addEventListener('keydown', event => {

    if (event.key === 'Escape') {

        if (container.dataset.view !== 'login') {

            setView('login');

        } else {

            hideToast();

        }

    }

});


/* ==================================================
   14. INITIAL APPLICATION STATE
================================================== */

setView('login');
