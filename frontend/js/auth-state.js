import { createAvatar } from './avatar.js';
import { t } from './i18n.js';
import {
    clearAuthState as clearSessionAuthState,
    getAuthToken,
    getAuthUser,
} from './auth-session.js';

export function renderAccountLink() {
    const slot = document.querySelector('[data-auth-slot]');
    if (!slot) return;

    const token = getAuthToken();
    const user = token ? getAuthUser() : null;
    if (!user) clearAuthState();

    const link = document.createElement('a');
    link.className = 'login-link';

    if (user) {
        link.href = '/account';
        link.classList.add('account-link');
        link.append(createAvatar(user, 'header-avatar'));
        const name = document.createElement('span');
        name.textContent = user.name || t('account.title');
        link.append(name);
    } else {
        link.href = '/login';
        link.textContent = t('nav.login');
    }

    slot.replaceChildren(link);
    document.querySelectorAll('[data-post-link]').forEach((postLink) => {
        postLink.href = user ? '/properties/new' : '/login?next=%2Fproperties%2Fnew';
    });
}

export function clearAuthState() {
    clearSessionAuthState();
}
