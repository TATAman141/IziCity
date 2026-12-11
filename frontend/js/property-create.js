import { renderAccountLink } from './auth-state.js';
import { clearAuthState, getAuthToken, setAuthUser } from './auth-session.js';
import { initI18n, t } from './i18n.js';

const token = getAuthToken();
if (!token) location.replace('/login?next=%2Fproperties%2Fnew');

const form = document.querySelector('#property-form');
const status = document.querySelector('#create-status');
const submitButton = form.querySelector('[type="submit"]');

initI18n();
renderAccountLink();
bindMobileNavigation();
form.elements.builtYear.max = String(new Date().getFullYear());
verifySession();
form.addEventListener('submit', submitProperty);

async function verifySession() {
    try {
        const response = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('session');
        const user = await response.json();
        setAuthUser(user);
        renderAccountLink();
    } catch {
        clearAuthState();
        location.replace('/login?next=%2Fproperties%2Fnew');
    }
}

async function submitProperty(event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const values = Object.fromEntries(new FormData(form));
    const payload = {
        ...values,
        price: Number(values.price),
        area: Number(values.area),
        rooms: optionalNumber(values.rooms),
        imageUrl: values.imageUrl.trim() || null,
        floor: optionalNumber(values.floor),
        totalFloors: optionalNumber(values.totalFloors),
        builtYear: optionalNumber(values.builtYear),
        bathroom: values.bathroom || null,
        balcony: values.balcony || null,
        renovation: values.renovation || null,
        hasParking: optionalBoolean(values.hasParking),
        hasElevator: optionalBoolean(values.hasElevator),
        isFurnished: optionalBoolean(values.isFurnished),
        petsAllowed: optionalBoolean(values.petsAllowed),
    };

    submitButton.disabled = true;
    submitButton.textContent = t('create.publishing');
    status.textContent = '';

    try {
        const response = await fetch('/api/properties', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(t('create.publishError'));
        location.assign(`/properties/${result.id}`);
    } catch (error) {
        status.textContent = error instanceof TypeError ? t('create.publishError') : error.message;
        submitButton.disabled = false;
        submitButton.textContent = t('create.publish');
    }
}

function optionalNumber(value) {
    return value === '' ? null : Number(value);
}

function optionalBoolean(value) {
    return value === '' ? null : value === 'true';
}

function bindMobileNavigation() {
    const menuButton = document.querySelector('.menu-btn');
    const navigation = document.querySelector('.nav');
    if (!menuButton || !navigation) return;
    menuButton.addEventListener('click', () => {
        const isOpen = navigation.classList.toggle('open');
        menuButton.setAttribute('aria-expanded', String(isOpen));
    });
    navigation.addEventListener('click', (event) => {
        if (event.target.closest('a')) {
            navigation.classList.remove('open');
            menuButton.setAttribute('aria-expanded', 'false');
        }
    });
}
