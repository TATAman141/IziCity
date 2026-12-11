import { getLanguage, t } from './i18n.js';

export function createAvatar(user = {}, className = '') {
    const avatar = document.createElement('span');
    avatar.className = `user-avatar ${className}`.trim();
    avatar.setAttribute('role', 'img');
    avatar.setAttribute('aria-label', t('avatar.label', { name: user.name || 'iziCity' }));

    const initial = document.createElement('span');
    initial.className = 'avatar-initial';
    const name = typeof user.name === 'string' ? user.name.trim() : '';
    const locale = {
        ru: 'ru-RU',
        en: 'en',
        kz: 'kk-KZ',
    }[getLanguage()];
    initial.textContent = name.charAt(0).toLocaleUpperCase(locale) || '?';
    avatar.append(initial);

    if (typeof user.avatarUrl === 'string' && user.avatarUrl) {
        const image = document.createElement('img');
        image.className = 'avatar-image';
        image.src = user.avatarUrl;
        image.alt = '';
        image.addEventListener('error', () => image.remove(), { once: true });
        avatar.append(image);
    }

    return avatar;
}
