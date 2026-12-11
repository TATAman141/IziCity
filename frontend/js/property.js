import { renderAccountLink } from './auth-state.js';
import { createAvatar } from './avatar.js';
import { getAuthToken, getAuthUser } from './auth-session.js';
import { getLanguage, initI18n, t } from './i18n.js';

const propertyPage = document.querySelector('#property-page');
const propertyId = Number(location.pathname.split('/').filter(Boolean).at(-1));

initI18n();
renderAccountLink();
bindMobileNavigation();
loadProperty();

async function loadProperty() {
    try {
        const response = await fetch(`/api/properties/${propertyId}`);
        const property = await response.json();

        if (!response.ok) throw new Error(t('property.notFound'));

        document.title = `${property.title} — iziCity`;
        renderProperty(property);
    } catch (error) {
        renderNotFound(t('property.notFound'));
    }
}

function renderProperty(property) {
    const titleBar = createElement('header', 'property-titlebar');
    const title = textElement('h1', '', createHeadline(property));
    const titleActions = createElement('div', 'property-title-actions');
    const noteButton = createElement('button', 'outline-action');
    noteButton.type = 'button';
    const noteIcon = textElement('span', '', '▱');
    noteIcon.setAttribute('aria-hidden', 'true');
    noteButton.append(noteIcon, document.createTextNode(` ${t('property.note')}`));
    const favoriteButton = createElement('button', 'outline-action');
    favoriteButton.type = 'button';
    const updateFavoriteButton = () => {
        const selected = getFavorites().includes(property.id);
        favoriteButton.classList.toggle('is-favorite', selected);
        favoriteButton.setAttribute('aria-pressed', String(selected));
        const icon = textElement('span', '', selected ? '♥' : '♡');
        icon.setAttribute('aria-hidden', 'true');
        favoriteButton.replaceChildren(
            icon,
            document.createTextNode(
                ` ${t(selected ? 'property.favoriteYes' : 'property.favoriteNo')}`,
            ),
        );
    };
    updateFavoriteButton();
    favoriteButton.addEventListener('click', () => {
        const favorites = getFavorites();
        const exists = favorites.includes(property.id);
        localStorage.setItem(
            'izicity-favorites',
            JSON.stringify(
                exists ? favorites.filter((id) => id !== property.id) : [...favorites, property.id],
            ),
        );
        updateFavoriteButton();
    });
    titleActions.append(noteButton, favoriteButton);
    if (canManageProperty(property)) {
        const editButton = createElement('button', 'outline-action property-edit');
        editButton.type = 'button';
        editButton.textContent = t('property.edit');
        editButton.addEventListener('click', () => openEditDialog(property));
        const deleteButton = createElement('button', 'outline-action property-delete');
        deleteButton.type = 'button';
        deleteButton.textContent = t('property.remove');
        deleteButton.addEventListener('click', () => deleteProperty(property, deleteButton));
        titleActions.append(editButton, deleteButton);
    }
    titleBar.append(title, titleActions);

    const noteForm = createElement('form', 'property-note-form');
    noteForm.hidden = true;
    const noteLabel = textElement('label', '', t('property.noteLabel'));
    const noteInput = createElement('textarea');
    noteInput.rows = 3;
    noteInput.maxLength = 500;
    noteInput.placeholder = t('property.notePlaceholder');
    noteInput.value = localStorage.getItem(`izicity-note-${property.id}`) || '';
    noteInput.setAttribute('aria-label', t('property.noteLabel'));
    const saveNote = createElement('button', 'note-save');
    saveNote.type = 'submit';
    saveNote.textContent = t('property.saveNote');
    const noteStatus = textElement('span', 'note-status', '');
    noteLabel.append(noteInput);
    noteForm.append(noteLabel, saveNote, noteStatus);
    noteButton.addEventListener('click', () => {
        noteForm.hidden = !noteForm.hidden;
        if (!noteForm.hidden) noteInput.focus();
    });
    noteForm.addEventListener('submit', (event) => {
        event.preventDefault();
        localStorage.setItem(`izicity-note-${property.id}`, noteInput.value.trim());
        noteStatus.textContent = t('property.saved');
    });

    const priceRow = createElement('section', 'property-pricebar');
    const price = textElement(
        'strong',
        'detail-price',
        formatPrice(property.price, property.dealType),
    );
    const tags = createElement('div', 'property-tags');
    tags.append(
        createTag(
            '↻',
            property.dealType === 'rent' ? t('property.rent') : t('property.sale'),
            'blue',
        ),
        createTag('⌂', propertyTypeLabel(property.type), 'orange'),
        createTag('⌖', property.city, 'red'),
    );
    priceRow.append(price, tags);

    const details = createElement('section', 'property-summary');
    details.setAttribute('aria-label', t('property.characteristics'));
    const address = `${property.city}, ${property.address}`;
    const items = [
        [t('property.city'), address],
        [t('property.propertyType'), propertyTypeLabel(property.type)],
        [
            t('property.deal'),
            property.dealType === 'rent' ? t('property.rent') : t('property.sale'),
        ],
        [t('property.rooms'), property.rooms ? `${property.rooms}` : t('property.notSpecified')],
        [t('property.area'), `${property.area} м²`],
    ];
    const featureRows = [
        [
            'bathroom',
            t('search.bathroom'),
            {
                shared: 'search.bathroomShared',
                separate: 'search.bathroomSeparate',
            },
        ],
        [
            'balcony',
            t('search.balcony'),
            {
                none: 'search.balconyNone',
                balcony: 'search.balconyOnly',
                loggia: 'search.loggia',
            },
        ],
        [
            'renovation',
            t('search.renovation'),
            {
                none: 'search.renovationNone',
                cosmetic: 'search.renovationCosmetic',
                euro: 'search.renovationEuro',
                designer: 'search.renovationDesigner',
            },
        ],
        ['hasParking', t('search.parking')],
        ['hasElevator', t('search.elevator')],
        ['isFurnished', t('search.furnished')],
        ['petsAllowed', t('search.pets')],
    ];
    for (const [field, label, options] of featureRows) {
        if (property[field] === null || property[field] === undefined) continue;
        const value = options
            ? t(options[property[field]])
            : t(property[field] ? 'search.yes' : 'search.no');
        items.push([label, value]);
    }
    if (property.floor !== null && property.floor !== undefined) {
        const floor = property.totalFloors
            ? `${property.floor} / ${property.totalFloors}`
            : String(property.floor);
        items.push([t('search.floor'), floor]);
    } else if (property.totalFloors !== null && property.totalFloors !== undefined) {
        items.push([t('search.totalFloors'), String(property.totalFloors)]);
    }
    if (property.builtYear !== null && property.builtYear !== undefined) {
        items.push([t('search.builtYear'), String(property.builtYear)]);
    }
    items.forEach(([label, value]) => details.append(createSpecRow(label, value)));

    const ownerCard = createOwnerCard(property.owner);
    const leftColumn = createElement('div', 'property-left-column');
    leftColumn.append(details, ownerCard);

    const images = getPropertyImages(property);
    const gallery = createGallery(images, property.title);
    const description = createElement('section', 'property-description-block');
    description.append(
        textElement('h2', '', t('property.description')),
        textElement('p', '', property.description || t('property.noDescription')),
    );
    gallery.append(description);

    const content = createElement('div', 'property-content');
    content.append(leftColumn, gallery);

    propertyPage.replaceChildren(titleBar, noteForm, priceRow, content);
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

function createGallery(images, title) {
    const gallery = createElement('section', 'property-gallery');
    gallery.setAttribute('aria-label', t('property.photos'));
    const stage = createElement('div', 'gallery-stage');
    const mainImage = createElement('img', 'gallery-main-image');
    mainImage.src = images[0];
    mainImage.alt = title;
    mainImage.loading = 'eager';
    stage.append(mainImage);
    gallery.append(stage);

    const thumbs = createElement('div', 'gallery-thumbnails');
    thumbs.setAttribute('aria-label', t('property.choosePhoto'));
    images.forEach((src, index) => {
        const button = createElement('button', 'gallery-thumb');
        button.type = 'button';
        button.setAttribute('aria-label', t('property.photo', { count: index + 1 }));
        button.setAttribute('aria-pressed', String(index === 0));
        if (index === 0) button.classList.add('is-selected');
        const image = createElement('img');
        image.src = src;
        image.alt = '';
        image.loading = 'lazy';
        button.append(image);
        button.addEventListener('click', () => {
            mainImage.src = src;
            thumbs.querySelectorAll('.gallery-thumb').forEach((thumb) => {
                const selected = thumb === button;
                thumb.classList.toggle('is-selected', selected);
                thumb.setAttribute('aria-pressed', String(selected));
            });
        });
        thumbs.append(button);
    });
    gallery.append(thumbs);
    return gallery;
}

function getPropertyImages(property) {
    const sources = Array.isArray(property.images)
        ? property.images
        : Array.isArray(property.imageUrls)
          ? property.imageUrls
          : [property.imageUrl];
    const images = [...new Set(sources.filter((src) => typeof src === 'string' && src.trim()))];
    return images.length ? images : ['/assets/NovoStroyka.png'];
}

function createSpecRow(label, value) {
    const row = createElement('div', 'spec-row');
    row.append(
        textElement('span', 'spec-label', label),
        createElement('span', 'spec-leader'),
        textElement('span', 'spec-value', value),
    );
    return row;
}

function createOwnerCard(owner = {}) {
    const card = createElement('section', 'detail-owner');
    const avatar = createAvatar(owner, 'owner-avatar');
    card.append(
        textElement('span', 'owner-caption', t('property.author')),
        avatar,
        textElement('strong', 'owner-name', owner.name || t('property.ownerFallback')),
        textElement('span', 'owner-role', t('property.authorRole')),
    );
    if (owner.email) {
        const email = createElement('a', 'owner-email');
        email.href = `mailto:${owner.email}`;
        email.textContent = owner.email;
        const message = createElement('a', 'owner-message');
        message.href = `mailto:${owner.email}?subject=${encodeURIComponent(t('property.messageSubject'))}`;
        message.textContent = t('property.message');
        card.append(email, message);
    } else {
        card.append(textElement('span', 'owner-contact-hint', t('property.noContacts')));
    }
    return card;
}

function createTag(icon, label, color) {
    const tag = createElement('span', `property-tag ${color}`);
    const mark = textElement('span', 'tag-icon', icon);
    mark.setAttribute('aria-hidden', 'true');
    tag.append(mark, textElement('span', '', label));
    return tag;
}

function createHeadline(property) {
    return [property.title, `${property.area} м²`, `${property.city}, ${property.address}`]
        .filter(Boolean)
        .join(' · ');
}

function propertyTypeLabel(type) {
    const keys = {
        apartment: 'apartment',
        house: 'house',
        commercial: 'commercial',
        land: 'land',
        new_building: 'newBuilding',
    };
    return t(`property.${keys[type] || 'realEstate'}`);
}

function getFavorites() {
    try {
        const favorites = JSON.parse(localStorage.getItem('izicity-favorites') || '[]');
        return Array.isArray(favorites) ? favorites : [];
    } catch {
        return [];
    }
}

function canManageProperty(property) {
    const user = getAuthUser();
    return Boolean(
        getAuthToken() && user && (user.role === 'admin' || user.id === property.ownerId),
    );
}

function openEditDialog(property) {
    const dialog = createElement('dialog', 'property-edit-dialog');
    const form = createElement('form', 'property-edit-form');
    form.method = 'dialog';
    const heading = textElement('h2', '', t('property.editTitle'));
    const status = textElement('p', 'property-edit-status', '');

    const fields = [
        {
            name: 'title',
            label: t('property.title'),
            value: property.title,
            type: 'text',
            required: true,
        },
        {
            name: 'city',
            label: t('property.city'),
            value: property.city,
            type: 'text',
            required: true,
        },
        {
            name: 'address',
            label: t('property.address'),
            value: property.address,
            type: 'text',
            required: true,
        },
        {
            name: 'price',
            label: t('property.price'),
            value: property.price,
            type: 'number',
            required: true,
            min: 1,
        },
        {
            name: 'area',
            label: t('property.area'),
            value: property.area,
            type: 'number',
            required: true,
            min: 0.1,
            step: 0.1,
        },
        {
            name: 'rooms',
            label: t('property.rooms'),
            value: property.rooms,
            type: 'number',
            min: 0,
        },
        {
            name: 'bathroom',
            label: t('search.bathroom'),
            value: property.bathroom,
            options: [
                ['shared', 'search.bathroomShared'],
                ['separate', 'search.bathroomSeparate'],
            ],
        },
        {
            name: 'floor',
            label: t('search.floor'),
            value: property.floor,
            type: 'number',
            min: 0,
        },
        {
            name: 'totalFloors',
            label: t('search.totalFloors'),
            value: property.totalFloors,
            type: 'number',
            min: 1,
        },
        {
            name: 'balcony',
            label: t('search.balcony'),
            value: property.balcony,
            options: [
                ['none', 'search.balconyNone'],
                ['balcony', 'search.balconyOnly'],
                ['loggia', 'search.loggia'],
            ],
        },
        {
            name: 'renovation',
            label: t('search.renovation'),
            value: property.renovation,
            options: [
                ['none', 'search.renovationNone'],
                ['cosmetic', 'search.renovationCosmetic'],
                ['euro', 'search.renovationEuro'],
                ['designer', 'search.renovationDesigner'],
            ],
        },
        {
            name: 'builtYear',
            label: t('search.builtYear'),
            value: property.builtYear,
            type: 'number',
            min: 1800,
            max: new Date().getFullYear(),
        },
        {
            name: 'hasParking',
            label: t('search.parking'),
            value: property.hasParking,
            boolean: true,
        },
        {
            name: 'hasElevator',
            label: t('search.elevator'),
            value: property.hasElevator,
            boolean: true,
        },
        {
            name: 'isFurnished',
            label: t('search.furnished'),
            value: property.isFurnished,
            boolean: true,
        },
        {
            name: 'petsAllowed',
            label: t('search.pets'),
            value: property.petsAllowed,
            boolean: true,
        },
    ];
    fields.forEach(
        ({ name, label: labelText, value, type, required, min, max, step, options, boolean }) => {
            const label = createElement('label');
            label.textContent = labelText;
            if (options || boolean) {
                const select = createElement('select');
                select.name = name;
                select.append(createSelectOption('', t('search.unspecified')));
                const choices = boolean
                    ? [
                          ['true', 'search.yes'],
                          ['false', 'search.no'],
                      ]
                    : options;
                choices.forEach(([optionValue, key]) =>
                    select.append(createSelectOption(optionValue, t(key))),
                );
                select.value = value ?? '';
                label.append(select);
            } else {
                const input = createElement('input');
                input.name = name;
                input.type = type;
                input.value = value ?? '';
                input.required = Boolean(required);
                if (min !== undefined) input.min = String(min);
                if (max !== undefined) input.max = String(max);
                if (step !== undefined) input.step = String(step);
                label.append(input);
            }
            form.append(label);
        },
    );

    const descriptionLabel = createElement('label');
    descriptionLabel.textContent = t('property.description');
    const description = createElement('textarea');
    description.name = 'description';
    description.required = true;
    description.rows = 5;
    description.value = property.description || '';
    descriptionLabel.append(description);
    form.append(descriptionLabel);

    const actions = createElement('div', 'property-edit-actions');
    const cancel = createElement('button', 'property-edit-cancel');
    cancel.type = 'button';
    cancel.textContent = t('search.cancel');
    cancel.addEventListener('click', () => dialog.close());
    const save = createElement('button', 'property-edit-save');
    save.type = 'submit';
    save.textContent = t('property.saveChanges');
    actions.append(cancel, save);
    form.append(status, actions);
    dialog.append(heading, form);
    document.body.append(dialog);

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        save.disabled = true;
        save.textContent = t('property.saving');
        status.textContent = '';
        const values = Object.fromEntries(new FormData(form));
        const payload = {
            ...values,
            price: Number(values.price),
            area: Number(values.area),
            rooms: optionalNumber(values.rooms),
            imageUrl: property.imageUrl,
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
        try {
            const token = getAuthToken();
            const response = await fetch(`/api/properties/${property.id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(t('property.updateError'));
            dialog.close();
            dialog.remove();
            location.reload();
        } catch (error) {
            status.textContent =
                error instanceof TypeError ? t('property.updateError') : error.message;
            save.disabled = false;
            save.textContent = t('property.saveChanges');
        }
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove());
    dialog.showModal();
}

function createSelectOption(value, label) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    return option;
}

function optionalNumber(value) {
    return value === '' ? null : Number(value);
}

function optionalBoolean(value) {
    return value === '' ? null : value === 'true';
}

async function deleteProperty(property, button) {
    if (!window.confirm(t('property.deleteConfirm'))) return;
    button.disabled = true;
    button.textContent = t('property.deleting');
    try {
        const token = getAuthToken();
        const response = await fetch(`/api/properties/${property.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok) throw new Error(t('property.deleteError'));
        location.assign('/properties');
    } catch (error) {
        button.disabled = false;
        button.textContent = t('property.remove');
        window.alert(error instanceof TypeError ? t('property.deleteError') : error.message);
    }
}

function renderNotFound(message) {
    const page = createElement('section', 'property-not-found');
    const homeLink = createElement('a');
    homeLink.href = '/properties';
    homeLink.textContent = t('property.back');
    page.append(
        textElement('h1', '', t('property.notFound')),
        textElement('p', '', message),
        homeLink,
    );
    homeLink.textContent = t('property.back');
    propertyPage.replaceChildren(page);
}

function formatPrice(price, dealType) {
    const formattedPrice = new Intl.NumberFormat(
        {
            ru: 'ru-KZ',
            en: 'en-KZ',
            kz: 'kk-KZ',
        }[getLanguage()],
    ).format(price);
    const suffix = dealType === 'rent' ? ` ₸${t('property.perMonth')}` : ' ₸';
    return `${formattedPrice}${suffix}`;
}

function createElement(tagName, className = '') {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    return element;
}

function textElement(tagName, className, text) {
    const element = createElement(tagName, className);
    element.textContent = text;
    return element;
}
