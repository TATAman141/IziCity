import { renderAccountLink } from './auth-state.js';
import { mountSearchWindow } from './search-window.js';
import { getLanguage, initI18n, t } from './i18n.js';

const pageSize = 20;
const list = document.querySelector('#catalog-list');
const status = document.querySelector('#catalog-status');
const pagination = document.querySelector('#catalog-pagination');
let { filters: currentFilters, page: currentPage } = readCatalogState();
let requestNumber = 0;

initI18n();
renderAccountLink();

mountSearchWindow(document.querySelector('#search-window'), {
    values: currentFilters,
    onSearch: (filters) => {
        currentFilters = cleanFilters(filters);
        currentPage = 1;
        updateAddress();
        loadProperties();
    },
}).catch((error) => {
    status.textContent = error.message;
});

window.addEventListener('popstate', () => {
    ({ filters: currentFilters, page: currentPage } = readCatalogState());
    loadProperties();
});

function formatPrice(price, dealType) {
    const formatted = new Intl.NumberFormat(
        {
            ru: 'ru-KZ',
            en: 'en-KZ',
            kz: 'kk-KZ',
        }[getLanguage()],
    ).format(price);
    return `${formatted} ₸${dealType === 'rent' ? t('property.perMonth') : ''}`;
}

function createCard(property) {
    const card = document.createElement('a');
    card.className = 'catalog-card';
    card.href = `/properties/${property.id}`;

    const image = document.createElement('img');
    image.src = property.imageUrl || '/assets/NovoStroyka.png';
    image.alt = property.title;
    image.loading = 'lazy';

    const content = document.createElement('div');
    content.className = 'catalog-card-content';

    const heading = document.createElement('div');
    heading.className = 'catalog-card-heading';

    const title = document.createElement('h2');
    title.textContent = `${property.title} · ${property.area} м²`;

    const price = document.createElement('strong');
    price.textContent = formatPrice(property.price, property.dealType);
    heading.append(title, price);

    const address = document.createElement('p');
    address.className = 'catalog-card-address';
    address.textContent = `${property.city} · ${property.address}`;

    const description = document.createElement('p');
    description.className = 'catalog-card-description';
    description.textContent = property.description;

    const details = document.createElement('span');
    details.className = 'catalog-card-details';
    const deal = property.dealType === 'rent' ? t('catalog.rent') : t('catalog.sale');
    const rooms = property.rooms ? t('catalog.rooms', { count: property.rooms }) : '';
    details.textContent = [deal, rooms, `${property.area} м²`].filter(Boolean).join(' · ');

    content.append(heading, address, description, details);
    card.append(image, content);
    return card;
}

async function loadProperties() {
    const requestId = ++requestNumber;
    status.textContent = t('catalog.loading');
    list.replaceChildren();
    pagination.replaceChildren();

    const query = new URLSearchParams(currentFilters);
    query.set('page', String(currentPage));
    query.set('limit', String(pageSize));

    try {
        const response = await fetch(`/api/properties?${query}`);
        const result = await response.json();
        if (requestId !== requestNumber) return;
        if (!response.ok) throw new Error(result.error || t('catalog.loadError'));

        const { items, pagination: pageInfo } = result;
        if (!Array.isArray(items) || !pageInfo) throw new Error(t('catalog.invalidResponse'));

        currentPage = pageInfo.page;
        replaceAddress();
        status.textContent = createStatusText(pageInfo);
        list.append(...items.map(createCard));
        renderPagination(pageInfo);
    } catch (error) {
        if (requestId !== requestNumber) return;
        status.textContent = error instanceof TypeError ? t('catalog.loadError') : error.message;
    }
}

function createStatusText({ page, limit, total }) {
    if (!total) return t('catalog.empty');
    const first = (page - 1) * limit + 1;
    const last = Math.min(page * limit, total);
    return t('catalog.shown', {
        first,
        last,
        total,
    });
}

function renderPagination({ page, totalPages }) {
    if (totalPages <= 1) return;

    const navigation = document.createElement('nav');
    navigation.className = 'catalog-pagination';
    navigation.setAttribute('aria-label', t('catalog.pages'));

    if (page > 1)
        navigation.append(
            createPageButton(t('catalog.previous'), page - 1, 'catalog-page-previous'),
        );
    for (const item of paginationItems(page, totalPages)) {
        if (item === 'ellipsis') {
            const gap = document.createElement('span');
            gap.className = 'catalog-page-gap';
            gap.setAttribute('aria-hidden', 'true');
            gap.textContent = '…';
            navigation.append(gap);
        } else {
            navigation.append(
                createPageButton(String(item), item, 'catalog-page-number', item === page),
            );
        }
    }
    if (page < totalPages)
        navigation.append(createPageButton(t('catalog.next'), page + 1, 'catalog-page-next'));
    pagination.append(navigation);
}

function createPageButton(label, page, className, isCurrent = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `catalog-page-button ${className}`;
    button.textContent = label;
    if (isCurrent) {
        button.classList.add('is-current');
        button.setAttribute('aria-current', 'page');
    }
    button.addEventListener('click', () => {
        if (page === currentPage) return;
        currentPage = page;
        updateAddress();
        loadProperties();
    });
    return button;
}

function paginationItems(page, totalPages) {
    if (totalPages <= 8) return Array.from({ length: totalPages }, (_, index) => index + 1);
    if (page <= 4) return [1, 2, 3, 4, 5, 6, 7, 'ellipsis', totalPages];
    if (page >= totalPages - 3)
        return [
            1,
            'ellipsis',
            totalPages - 6,
            totalPages - 5,
            totalPages - 4,
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages,
        ];
    return [1, 'ellipsis', page - 2, page - 1, page, page + 1, page + 2, 'ellipsis', totalPages];
}

function readCatalogState() {
    const params = new URLSearchParams(location.search);
    const filters = {};
    for (const [key, value] of params) {
        if (key !== 'page' && key !== 'limit' && value) filters[key] = value;
    }
    return {
        filters,
        page: validPage(params.get('page')),
    };
}

function cleanFilters(filters) {
    return Object.fromEntries(
        Object.entries(filters).filter(
            ([key, value]) => key !== 'page' && key !== 'limit' && value,
        ),
    );
}

function validPage(value) {
    const page = Number(value);
    return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

function updateAddress() {
    history.pushState({}, '', catalogUrl());
}

function replaceAddress() {
    history.replaceState({}, '', catalogUrl());
}

function catalogUrl() {
    const query = new URLSearchParams(currentFilters);
    if (currentPage > 1) query.set('page', String(currentPage));
    return query.size ? `/properties?${query}` : '/properties';
}

loadProperties();
