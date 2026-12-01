'use strict';

/* 1. Element references and temporary demo state */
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
let recoveryEmail = ''; // Memory only. Not proof of account ownership.
const views = {
    login: { form: $('signInView'), panel: $('loginPanel') },
    register: { form: $('signUpView'), panel: $('registerPanel') },
    forgot: { form: $('forgotView'), panel: $('forgotPanel') },
    reset: { form: $('resetView'), panel: $('resetPanel') }
};

/* 2. Email format validation (no backend / no account lookup) */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email);
}

/* 3. Password visibility */
const eyeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const eyeOffIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 5.1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8M6.2 6.2A17 17 0 0 0 2 12s3.6 7 10 7a9 9 0 0 0 4.1-.9M10 10a3 3 0 0 0 4 4"/></svg>';
function setPasswordVisibility(button, visible) {
    const input = $(button.dataset.password);
    input.type = visible ? 'text' : 'password';
    button.innerHTML = visible ? eyeOffIcon : eyeIcon;
    button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    button.setAttribute('aria-pressed', String(visible));
}
const passwordButtons = [...document.querySelectorAll('[data-password]')];
passwordButtons.forEach(button => {
    setPasswordVisibility(button, false);
    button.addEventListener('click', () => {
        setPasswordVisibility(button, $(button.dataset.password).type === 'password');
    });
});
function maskPasswords() {
    passwordButtons.forEach(button => setPasswordVisibility(button, false));
}
function clearResetForm() {
    resetForm.reset();
    confirmPassword.setCustomValidity('');
    confirmPassword.removeAttribute('aria-invalid');
    passwordError.textContent = '';
}

/* 4. Animated navigation */
function setView(viewName) {
    if (!Object.hasOwn(views, viewName)) return;
    const previous = container.dataset.view;
    if (viewName === previous) return;
    // Reset view is only available after a valid email format was submitted.
    // This is a demo UI gate, NOT an authentication/security check.
    if (viewName === 'reset' && !recoveryEmail) return;
    const sameSide = (previous === 'forgot' && viewName === 'reset') ||
                     (previous === 'reset' && viewName === 'forgot');
    container.classList.toggle('same-side', sameSide);
    container.dataset.direction = (viewName === 'login' || (previous === 'reset' && viewName === 'forgot')) ? 'backward' : 'forward';
    if (viewName === 'forgot' && previous === 'login') {
        forgotEmail.value = loginEmail.value.trim();
    }
    if (previous === 'reset') clearResetForm();
    if (viewName === 'login') {
        recoveryEmail = '';
        $('resetAccount').textContent = '';
        forgotForm.reset();
    }
    maskPasswords();
    if (document.activeElement && container.contains(document.activeElement)) document.activeElement.blur();
    container.dataset.view = viewName;
    Object.entries(views).forEach(([name, elements]) => {
        elements.form.inert = name !== viewName;
        elements.panel.inert = name !== viewName;
    });
    views[viewName].form.querySelector('h1').focus({ preventScroll: true });
}
document.querySelectorAll('[data-view-target]').forEach(button => {
    button.addEventListener('click', () => setView(button.dataset.viewTarget));
});

/* 5. Light / dark mode (only theme is stored locally) */
function applyTheme(theme) {
    const dark = theme === 'dark';
    document.body.classList.toggle('dark-mode', dark);
    themeToggle.setAttribute('aria-pressed', String(dark));
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
try { applyTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'); }
catch { applyTheme('light'); }
themeToggle.addEventListener('click', () => {
    const theme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem('theme', theme); } catch { /* Works without persistence. */ }
});

/* 6. Toast notifications */
function showToast(title, message, type = 'success') {
    clearTimeout(toastTimer);
    toast.classList.remove('success', 'info', 'error');
    toast.classList.add(type);
    $('toastIcon').textContent = type === 'error' ? '!' : type === 'info' ? 'ⓘ' : '✓';
    $('toastTitle').textContent = title;
    $('toastMessage').textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, 4000);
}
function hideToast() { clearTimeout(toastTimer); toast.classList.remove('show'); }
$('toastClose').addEventListener('click', hideToast);

/* 7. Login and registration remain simulations */
loginForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!isValidEmail(loginEmail.value.trim())) {
        showToast('Invalid Email', 'Please enter a valid email address.', 'error');
        return;
    }
    showToast('Login Simulation', 'Authentication is not connected yet.', 'info');
    loginPassword.value = '';
    maskPasswords();
});
registerForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = $('registerName').value.trim();
    const email = $('registerEmail').value.trim();
    if (!name || !isValidEmail(email) || $('registerPassword').value.length < 8) {
        showToast('Invalid Registration', 'Enter a name, valid email and password of at least 8 characters.', 'error');
        return;
    }
    loginEmail.value = email;
    loginPassword.value = '';
    registerForm.reset();
    setView('login');
    showToast('Registration Simulation Complete', `Welcome, ${name}! No account has been created yet.`);
});

/* 8. Forgot password -> reset password */
forgotForm.addEventListener('submit', event => {
    event.preventDefault();
    const email = forgotEmail.value.trim();
    if (!isValidEmail(email)) {
        showToast('Invalid Email', 'Use a valid email format, for example user@gmail.com.', 'error');
        forgotEmail.focus();
        return;
    }
    recoveryEmail = email;
    $('resetAccount').textContent = email;
    clearResetForm();
    setView('reset');
    showToast('Email Format Valid', 'Demo only: no account lookup or verification was performed.', 'info');
});

/* 9. New password and confirmation validation */
function validatePasswordMatch() {
    const mismatch = confirmPassword.value !== '' && newPassword.value !== confirmPassword.value;
    const message = mismatch ? 'Passwords do not match.' : '';
    confirmPassword.setCustomValidity(message);
    if (mismatch) confirmPassword.setAttribute('aria-invalid', 'true');
    else confirmPassword.removeAttribute('aria-invalid');
    passwordError.textContent = message;
    return !mismatch;
}
newPassword.addEventListener('input', validatePasswordMatch);
confirmPassword.addEventListener('input', validatePasswordMatch);
resetForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!recoveryEmail || container.dataset.view !== 'reset') {
        showToast('Start Again', 'Please enter your email first.', 'error');
        setView('forgot');
        return;
    }
    if (newPassword.value.length < 8 || confirmPassword.value.length < 8 || !validatePasswordMatch()) {
        resetForm.reportValidity();
        return;
    }
    // No password is stored or changed. This is a UI simulation only.
    loginEmail.value = recoveryEmail;
    loginPassword.value = '';
    setView('login');
    showToast('Password Reset Simulation', 'Demo completed successfully. No actual password was changed.');
});

/* 10. Social buttons and keyboard navigation */
document.querySelectorAll('.social-icon').forEach(button => {
    button.addEventListener('click', () => showToast(`${button.getAttribute('aria-label')} Sign In`, 'Social authentication is not connected yet.', 'info'));
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (container.dataset.view === 'reset') setView('forgot');
    else if (container.dataset.view !== 'login') setView('login');
    else hideToast();
});
// Text fallbacks remain visible if the external icon font cannot load.
if (document.fonts) {
    document.fonts.load('900 13px "Font Awesome 6 Brands"').then(() => {
        if (document.fonts.check('900 13px "Font Awesome 6 Brands"') && [...document.fonts].some(f => f.family.replace(/["']/g, '') === 'Font Awesome 6 Brands' && f.status === 'loaded')) document.body.classList.add('icons-ready');
    }).catch(() => {});
}
