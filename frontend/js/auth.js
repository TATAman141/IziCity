import { initI18n, t } from './i18n.js';
import { setAuthState } from './auth-session.js';

initI18n();
const form = document.querySelector('#auth-form');
const nameField = document.querySelector('#name-field');
const title = document.querySelector('#auth-title');
const subtitle = document.querySelector('#auth-subtitle');
const switchLabel = document.querySelector('#auth-switch-label');
const toggleButton = document.querySelector('#auth-toggle');
const submitButton = form.querySelector('.auth-submit');
const errorMessage = document.querySelector('#auth-error');
const passwordInput = form.elements.password;
const passwordConfirmationField = document.querySelector('#password-confirmation-field');
const passwordConfirmationInput = form.elements.passwordConfirmation;

let isRegisterMode = location.pathname === '/register';

updateFormMode();
toggleButton.addEventListener('click', toggleMode);
form.addEventListener('submit', submitAuthForm);
passwordInput.addEventListener('input', validatePasswordConfirmation);
passwordConfirmationInput.addEventListener('input', validatePasswordConfirmation);
form.querySelectorAll('[data-password-toggle]').forEach((button) => {
    button.addEventListener('click', () => togglePasswordVisibility(button));
});

function toggleMode() {
    isRegisterMode = !isRegisterMode;
    history.pushState({}, '', isRegisterMode ? '/register' : '/login');
    updateFormMode();
}

function updateFormMode() {
    document.title = t(isRegisterMode ? 'page.registerTitle' : 'page.loginTitle');
    nameField.hidden = !isRegisterMode;
    nameField.querySelector('input').required = isRegisterMode;
    passwordConfirmationField.hidden = !isRegisterMode;
    passwordConfirmationInput.required = isRegisterMode;
    passwordConfirmationInput.disabled = !isRegisterMode;
    if (!isRegisterMode) passwordConfirmationInput.value = '';
    passwordInput.autocomplete = isRegisterMode ? 'new-password' : 'current-password';
    passwordInput.placeholder = t(
        isRegisterMode ? 'auth.passwordRegisterPlaceholder' : 'auth.passwordLoginPlaceholder',
    );
    passwordConfirmationInput.placeholder = t('auth.confirmPasswordPlaceholder');
    validatePasswordConfirmation();

    title.textContent = t(isRegisterMode ? 'auth.registerTitle' : 'auth.loginTitle');
    subtitle.textContent = t(isRegisterMode ? 'auth.registerSubtitle' : 'auth.loginSubtitle');
    switchLabel.textContent = t(isRegisterMode ? 'auth.haveAccount' : 'auth.noAccount');
    toggleButton.textContent = t(isRegisterMode ? 'auth.loginTitle' : 'auth.create');
    submitButton.textContent = t(isRegisterMode ? 'auth.registerTitle' : 'auth.loginTitle');
    document.querySelector('#auth-heading').innerHTML = t(
        isRegisterMode ? 'auth.registerHeading' : 'auth.loginHeading',
    );
    document.querySelector('#auth-description').textContent = t(
        isRegisterMode ? 'auth.registerDescription' : 'auth.loginDescription',
    );
}

async function submitAuthForm(event) {
    event.preventDefault();
    if (isRegisterMode && passwordInput.value !== passwordConfirmationInput.value) {
        passwordConfirmationInput.setCustomValidity(t('auth.passwordMismatch'));
        passwordConfirmationInput.reportValidity();
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = t('auth.wait');
    errorMessage.textContent = '';

    const endpoint = isRegisterMode ? 'register' : 'login';
    const { passwordConfirmation, ...payload } = Object.fromEntries(new FormData(form));

    try {
        const response = await fetch(`/api/auth/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const result = await response.json();

        if (!response.ok) throw new Error(t('auth.requestError'));

        setAuthState(result.token, result.user);
        const next = new URLSearchParams(location.search).get('next');
        location.assign(next?.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (error) {
        errorMessage.textContent =
            error instanceof TypeError ? t('auth.requestError') : error.message;
        submitButton.disabled = false;
        submitButton.textContent = t(isRegisterMode ? 'auth.registerTitle' : 'auth.loginTitle');
    }
}

function validatePasswordConfirmation() {
    const mismatch =
        isRegisterMode &&
        passwordConfirmationInput.value &&
        passwordInput.value !== passwordConfirmationInput.value;
    passwordConfirmationInput.setCustomValidity(mismatch ? t('auth.passwordMismatch') : '');
}

function togglePasswordVisibility(button) {
    const input = button.closest('.password-control').querySelector('input');
    const isVisible = input.type === 'text';
    input.type = isVisible ? 'password' : 'text';
    button.setAttribute('aria-pressed', String(!isVisible));
    button.setAttribute('aria-label', t(isVisible ? 'auth.showPassword' : 'auth.hidePassword'));
}
