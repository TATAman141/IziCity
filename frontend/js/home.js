import { renderAccountLink } from './auth-state.js';
import { mountSearchWindow } from './search-window.js';
import { getLanguage, initI18n, t } from './i18n.js';

const propertyGrid = document.querySelector('#property-cards');

initI18n();
renderAccountLink();
loadFeaturedProperties();
mountSearchWindow(document.querySelector('#search-window'), {
    values: { city: 'Алматы' },
    onSearch: (filters) => {
        const query = new URLSearchParams(filters);
        location.assign(`/properties?${query}`);
    },
});

async function loadFeaturedProperties() {
    try {
        const response = await fetch('/api/properties?limit=20');
        const result = await response.json();

        if (!response.ok) throw new Error(result.error || 'Не удалось загрузить объявления');
        const properties = Array.isArray(result) ? result : result.items;
        if (!Array.isArray(properties)) throw new Error('Получен некорректный список объявлений');

        const featured = properties.slice(0, 20);
        propertyGrid.replaceChildren();

        if (featured.length === 0) {
            propertyGrid.textContent = t('home.empty');
            return;
        }

        featured.forEach((property) => {
            propertyGrid.append(createPropertyCard(property));
        });
    } catch {
        propertyGrid.textContent = t('home.loadError');
    }
}

function createPropertyCard(property) {
    const card = document.createElement('button');
    card.className = 'develop-card property-card-button';
    card.type = 'button';
    card.addEventListener('click', () => {
        location.assign(`/properties/${property.id}`);
    });

    const image = document.createElement('img');
    image.src = property.imageUrl || '/assets/NovoStroyka.png';
    image.alt = property.title;
    image.loading = 'lazy';

    const content = document.createElement('span');
    content.className = 'develop-copy';

    const titleAndPrice = document.createElement('span');
    titleAndPrice.className = 'property-line';

    const title = document.createElement('b');
    title.textContent = `${property.title} · ${property.area} м²`;

    const price = document.createElement('strong');
    price.textContent = formatPrice(property.price, property.dealType);
    titleAndPrice.append(title, price);

    const address = document.createElement('span');
    address.className = 'property-address';
    address.textContent = `${property.city} · ${property.address}`;

    const description = document.createElement('small');
    description.className = 'property-description';
    description.textContent = property.description;

    const details = document.createElement('small');
    details.className = 'property-meta';
    details.textContent = `${property.dealType === 'rent' ? t('catalog.rent') : t('catalog.sale')} · ${property.area} м²`;

    content.append(titleAndPrice, address, description, details);
    card.append(image, content);
    return card;
}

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
