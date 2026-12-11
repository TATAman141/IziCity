import { createAvatar } from './avatar.js';
import { clearAuthState, renderAccountLink } from './auth-state.js';
import { getAuthToken, setAuthUser } from './auth-session.js';
import { initI18n, t } from './i18n.js';

const token = getAuthToken();
if (!token) location.replace('/login');

const preview = document.querySelector('#avatar-preview');
const fileInput = document.querySelector('#avatar-file');
const removeButton = document.querySelector('#avatar-remove');
const saveButton = document.querySelector('#avatar-save');
const logoutButton = document.querySelector('#account-logout');
const status = document.querySelector('#account-status');
const myListingsStatus = document.querySelector('#my-listings-status');
const myListings = document.querySelector('#my-listings');
const myListingsPagination = document.querySelector('#my-listings-pagination');
const bulkPanel = document.querySelector('#bulk-panel');
const bulkFileInput = document.querySelector('#bulk-file');
const bulkStatus = document.querySelector('#bulk-status');
const bulkErrors = document.querySelector('#bulk-errors');
const bulkValidateButton = document.querySelector('#bulk-validate');
const bulkImportButton = document.querySelector('#bulk-import');
const adminPanel = document.querySelector('#admin-panel');
const adminSearchForm = document.querySelector('#admin-search-form');
const adminSearchInput = document.querySelector('#admin-search-query');
const adminResultsStatus = document.querySelector('#admin-results-status');
const adminListings = document.querySelector('#admin-listings');
const adminPagination = document.querySelector('#admin-pagination');
const roleSearchForm = document.querySelector('#role-search-form');
const roleSearchInput = document.querySelector('#role-search-query');
const roleResultsStatus = document.querySelector('#role-results-status');
const roleUserList = document.querySelector('#role-user-list');
const maxFileSize = 512 * 1024;
const myListingsPageSize = 10;
const adminPageSize = 10;
const maxBulkFileBytes = 900 * 1024;
let user;
let currentAvatar = null;
let draftAvatar = null;
let myListingsPage = 1;
let myListingsRequestNumber = 0;
let adminFilters = {};
let adminPage = 1;
let adminRequestNumber = 0;
let bulkProperties = null;

initI18n();
renderAccountLink();
loadProfile();

fileInput.addEventListener('change', handleFileSelection);
removeButton.addEventListener('click', () => {
    draftAvatar = null;
    fileInput.value = '';
    renderPreview();
    updateSaveButton();
    status.textContent = currentAvatar ? t('account.removePending') : t('account.initial');
});
saveButton.addEventListener('click', saveProfile);
logoutButton.addEventListener('click', logout);
adminSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(adminSearchForm));
    adminFilters = Object.fromEntries(Object.entries(values).filter(([, value]) => value));
    adminPage = 1;
    loadAdminListings();
});
roleSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    searchUsers(roleSearchInput.value.trim());
});
bulkFileInput.addEventListener('change', () => {
    bulkProperties = null;
    bulkImportButton.disabled = true;
    bulkErrors.replaceChildren();
    bulkStatus.textContent = '';
});
bulkValidateButton.addEventListener('click', validateBulkFile);
bulkImportButton.addEventListener('click', importBulkFile);

function logout() {
    clearAuthState();
    location.replace('/');
}

async function loadProfile() {
    try {
        const response = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (response.status === 401) {
            clearAuthState();
            location.replace('/login');
            return;
        }
        if (!response.ok) throw new Error(t('account.loadError'));

        user = result;
        currentAvatar = result.avatarUrl || null;
        draftAvatar = currentAvatar;
        setAuthUser(result);
        renderAccountLink();
        document.querySelector('#profile-name').textContent = result.name;
        document.querySelector('#profile-email').textContent = result.email;
        renderPreview();
        updateSaveButton();
        loadMyListings();
        if (result.role === 'business' || result.role === 'admin') {
            bulkPanel.hidden = false;
        }
        if (result.role === 'admin') {
            adminPanel.hidden = false;
            loadAdminListings();
        }
    } catch (error) {
        if (error.message.includes('token') || error.message.includes('Authentication')) {
            clearAuthState();
            location.replace('/login');
            return;
        }
        status.textContent = error instanceof TypeError ? t('account.loadError') : error.message;
    }
}

async function handleFileSelection() {
    const file = fileInput.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        status.textContent = t('account.invalidType');
        fileInput.value = '';
        return;
    }
    if (file.size > maxFileSize) {
        status.textContent = t('account.invalidSize');
        fileInput.value = '';
        return;
    }

    try {
        draftAvatar = await readAsDataUrl(file);
        renderPreview();
        updateSaveButton();
        status.textContent = t('account.preview');
    } catch {
        status.textContent = t('account.readError');
    }
}

async function saveProfile() {
    saveButton.disabled = true;
    saveButton.textContent = t('account.saving');
    status.textContent = '';
    try {
        const response = await fetch('/api/auth/me', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ avatarUrl: draftAvatar }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(t('account.saveError'));

        user = result;
        currentAvatar = result.avatarUrl || null;
        draftAvatar = currentAvatar;
        setAuthUser(result);
        renderAccountLink();
        renderPreview();
        status.textContent = currentAvatar ? t('account.saved') : t('account.removed');
    } catch (error) {
        status.textContent = error instanceof TypeError ? t('account.saveError') : error.message;
    } finally {
        saveButton.textContent = t('account.save');
        updateSaveButton();
    }
}

function renderPreview() {
    preview.replaceChildren(
        createAvatar(
            {
                ...user,
                avatarUrl: draftAvatar,
            },
            'profile-avatar',
        ),
    );
}

function updateSaveButton() {
    saveButton.disabled = !user || draftAvatar === currentAvatar;
}

async function validateBulkFile() {
    const file = bulkFileInput.files?.[0];
    bulkProperties = null;
    bulkImportButton.disabled = true;
    bulkErrors.replaceChildren();
    if (!file) {
        bulkStatus.textContent = t('account.bulkChooseFile');
        return;
    }
    if (file.size > maxBulkFileBytes) {
        bulkStatus.textContent = t('account.bulkTooLarge');
        return;
    }

    bulkValidateButton.disabled = true;
    bulkStatus.textContent = t('account.bulkValidating');
    try {
        const parsed = JSON.parse(await file.text());
        if (
            !parsed ||
            typeof parsed !== 'object' ||
            Array.isArray(parsed) ||
            !Array.isArray(parsed.properties)
        ) {
            throw new Error(t('account.bulkFormatError'));
        }
        const response = await fetch('/api/properties/bulk/validate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(parsed),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || t('account.bulkValidationError'));
        if (!result.valid) {
            renderBulkErrors(result.errors || []);
            bulkStatus.textContent = t('account.bulkHasErrors', {
                count: result.errors?.length || 0,
            });
            return;
        }
        bulkProperties = parsed.properties;
        bulkStatus.textContent = t('account.bulkValid', { count: result.count });
        bulkImportButton.disabled = false;
    } catch (error) {
        bulkStatus.textContent =
            error instanceof SyntaxError
                ? t('account.bulkFormatError')
                : error instanceof TypeError
                  ? t('account.bulkValidationError')
                  : error.message;
    } finally {
        bulkValidateButton.disabled = false;
    }
}

async function importBulkFile() {
    if (!bulkProperties) return;
    if (!window.confirm(t('account.bulkConfirm', { count: bulkProperties.length }))) return;
    bulkImportButton.disabled = true;
    bulkValidateButton.disabled = true;
    bulkStatus.textContent = t('account.bulkImporting');
    bulkErrors.replaceChildren();
    try {
        const response = await fetch('/api/properties/bulk', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ properties: bulkProperties }),
        });
        const result = await response.json();
        if (!response.ok) {
            renderBulkErrors(result.errors || []);
            throw new Error(
                result.errors?.length
                    ? t('account.bulkHasErrors', { count: result.errors.length })
                    : result.error || t('account.bulkImportError'),
            );
        }
        bulkProperties = null;
        bulkFileInput.value = '';
        bulkStatus.textContent = t('account.bulkImported', { count: result.count });
        loadMyListings();
    } catch (error) {
        bulkStatus.textContent =
            error instanceof TypeError ? t('account.bulkImportError') : error.message;
        bulkImportButton.disabled = !bulkProperties;
    } finally {
        bulkValidateButton.disabled = false;
    }
}

function renderBulkErrors(errors) {
    bulkErrors.replaceChildren(
        ...errors.map(({ index, message }) => {
            const item = document.createElement('li');
            item.textContent = t('account.bulkRowError', {
                row: index,
                message,
            });
            return item;
        }),
    );
}

async function loadMyListings() {
    const requestId = ++myListingsRequestNumber;
    myListingsStatus.textContent = t('account.myListingsLoading');
    myListings.replaceChildren();
    myListingsPagination.replaceChildren();

    try {
        const query = new URLSearchParams({
            page: String(myListingsPage),
            limit: String(myListingsPageSize),
        });
        const response = await fetch(`/api/properties/mine?${query}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (requestId !== myListingsRequestNumber) return;
        if (!response.ok) throw new Error(t('account.myListingsLoadError'));
        if (!Array.isArray(result.items) || !result.pagination)
            throw new Error(t('account.myListingsLoadError'));

        myListingsPage = result.pagination.page;
        myListingsStatus.textContent = result.pagination.total
            ? t('account.myListingsCount', { count: result.pagination.total })
            : t('account.myListingsEmpty');
        myListings.append(...result.items.map(createMyListing));
        renderMyListingsPagination(result.pagination);
    } catch (error) {
        if (requestId !== myListingsRequestNumber) return;
        myListingsStatus.textContent =
            error instanceof TypeError ? t('account.myListingsLoadError') : error.message;
    }
}

function createMyListing(property) {
    return createListingCard(property, { openLabel: t('account.myListingsOpen') });
}

function renderMyListingsPagination({ page, totalPages }) {
    renderListingPagination(
        myListingsPagination,
        {
            page,
            totalPages,
        },
        t('account.myListingsPages'),
        (nextPage) => {
            myListingsPage = nextPage;
            loadMyListings();
        },
    );
}

async function loadAdminListings() {
    const requestId = ++adminRequestNumber;
    adminResultsStatus.textContent = t('account.adminLoading');
    adminListings.replaceChildren();
    adminPagination.replaceChildren();
    const query = new URLSearchParams({
        ...adminFilters,
        page: String(adminPage),
        limit: String(adminPageSize),
    });

    try {
        const response = await fetch(`/api/properties?${query}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (requestId !== adminRequestNumber) return;
        if (!response.ok) throw new Error(t('account.adminLoadError'));
        if (!Array.isArray(result.items) || !result.pagination)
            throw new Error(t('account.adminLoadError'));

        adminPage = result.pagination.page;
        adminResultsStatus.textContent = result.pagination.total
            ? t('account.adminCount', { count: result.pagination.total })
            : t('account.adminEmpty');
        adminListings.append(...result.items.map(createAdminListing));
        renderAdminPagination(result.pagination);
    } catch (error) {
        if (requestId !== adminRequestNumber) return;
        adminResultsStatus.textContent =
            error instanceof TypeError ? t('account.adminLoadError') : error.message;
    }
}

async function searchUsers(query) {
    roleUserList.replaceChildren();
    if (query.length < 2) {
        roleResultsStatus.textContent = t('roleManagement.searchTooShort');
        return;
    }

    roleResultsStatus.textContent = t('roleManagement.searching');
    try {
        const response = await fetch(`/api/auth/users?q=${encodeURIComponent(query)}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || t('roleManagement.searchError'));
        roleResultsStatus.textContent = result.length
            ? t('roleManagement.results', { count: result.length })
            : t('roleManagement.empty');
        roleUserList.append(...result.map(createRoleUserRow));
    } catch (error) {
        roleResultsStatus.textContent =
            error instanceof TypeError ? t('roleManagement.searchError') : error.message;
    }
}

function createRoleUserRow(target) {
    const row = document.createElement('article');
    row.className = 'role-user-row';

    const details = document.createElement('div');
    details.className = 'role-user-details';
    const name = document.createElement('strong');
    name.textContent = target.name;
    const email = document.createElement('span');
    email.textContent = target.email;
    details.append(name, email);

    const controls = document.createElement('div');
    controls.className = 'role-user-controls';
    const select = document.createElement('select');
    select.setAttribute('aria-label', t('roleManagement.roleLabel', { email: target.email }));
    for (const role of ['user', 'business', 'admin']) {
        const option = document.createElement('option');
        option.value = role;
        option.textContent = t(`roleManagement.roles.${role}`);
        option.selected = role === target.role;
        select.append(option);
    }

    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'admin-search-button';
    save.textContent = t('roleManagement.save');
    save.disabled = target.id === user.id;
    if (target.id === user.id) save.title = t('roleManagement.selfRoleDisabled');
    save.addEventListener('click', () => saveUserRole(target, select, save));
    controls.append(select, save);
    row.append(details, controls);
    return row;
}

async function saveUserRole(target, select, button) {
    const role = select.value;
    button.disabled = true;
    try {
        const response = await fetch(`/api/auth/users/${target.id}/role`, {
            method: 'PATCH',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ role }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || t('roleManagement.updateError'));
        roleResultsStatus.textContent = t('roleManagement.updated', {
            name: result.name,
            role: t(`roleManagement.roles.${result.role}`),
        });
        target.role = result.role;
        button.disabled = target.id === user.id;
    } catch (error) {
        button.disabled = false;
        roleResultsStatus.textContent =
            error instanceof TypeError ? t('roleManagement.updateError') : error.message;
    }
}

function createAdminListing(property) {
    const card = createListingCard(property, {
        ownerName: property.owner?.name,
        openLabel: t('account.adminOpen'),
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'admin-delete-button';
    remove.textContent = t('account.adminDelete');
    remove.addEventListener('click', () => deleteAdminListing(property, remove));
    card.querySelector('.admin-listing-actions').append(remove);
    return card;
}

function createListingCard(property, { ownerName, openLabel }) {
    const card = document.createElement('article');
    card.className = 'admin-listing';

    const image = document.createElement('img');
    image.className = 'admin-listing-image';
    image.src = property.imageUrl || '/assets/NovoStroyka.png';
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    image.addEventListener(
        'error',
        () => {
            if (image.src.endsWith('/assets/NovoStroyka.png')) return;
            image.src = '/assets/NovoStroyka.png';
        },
        { once: true },
    );

    const details = document.createElement('div');
    details.className = 'admin-listing-details';
    const heading = document.createElement('h3');
    const link = document.createElement('a');
    link.href = `/properties/${property.id}`;
    link.textContent = property.title;
    heading.append(link);

    const price = document.createElement('strong');
    price.className = 'admin-listing-price';
    const formattedPrice = new Intl.NumberFormat().format(property.price);
    price.textContent = `${formattedPrice} ₸${property.dealType === 'rent' ? t('property.perMonth') : ''}`;

    const description = document.createElement('p');
    description.className = 'admin-listing-description';
    description.textContent = property.description || t('property.noDescription');

    const metadata = document.createElement('p');
    metadata.textContent = [
        property.city,
        property.address,
        ownerName,
        t(property.dealType === 'rent' ? 'catalog.rent' : 'catalog.sale'),
    ]
        .filter(Boolean)
        .join(' · ');
    details.append(heading, price, description, metadata);

    const actions = document.createElement('div');
    actions.className = 'admin-listing-actions';
    const open = document.createElement('a');
    open.className = 'admin-open-link';
    open.href = link.href;
    open.textContent = openLabel;
    actions.append(open);
    card.append(image, details, actions);
    return card;
}

async function deleteAdminListing(property, button) {
    if (!window.confirm(t('account.adminDeleteConfirm', { title: property.title }))) return;
    button.disabled = true;
    try {
        const response = await fetch(`/api/properties/${property.id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || t('account.adminDeleteError'));
        adminResultsStatus.textContent = t('account.adminDeleted');
        loadAdminListings();
        if (property.ownerId === user.id) loadMyListings();
    } catch (error) {
        button.disabled = false;
        adminResultsStatus.textContent =
            error instanceof TypeError ? t('account.adminDeleteError') : error.message;
    }
}

function renderAdminPagination({ page, totalPages }) {
    renderListingPagination(
        adminPagination,
        {
            page,
            totalPages,
        },
        t('account.adminPages'),
        (nextPage) => {
            adminPage = nextPage;
            loadAdminListings();
        },
    );
}

function renderListingPagination(container, { page, totalPages }, label, onPageChange) {
    if (totalPages <= 1) return;
    const navigation = document.createElement('nav');
    navigation.className = 'catalog-pagination';
    navigation.setAttribute('aria-label', label);
    if (page > 1)
        navigation.append(
            createListingPageButton(
                t('catalog.previous'),
                page - 1,
                'catalog-page-previous',
                false,
                onPageChange,
            ),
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
                createListingPageButton(
                    String(item),
                    item,
                    'catalog-page-number',
                    item === page,
                    onPageChange,
                ),
            );
        }
    }
    if (page < totalPages)
        navigation.append(
            createListingPageButton(
                t('catalog.next'),
                page + 1,
                'catalog-page-next',
                false,
                onPageChange,
            ),
        );
    container.append(navigation);
}

function createListingPageButton(label, page, className, isCurrent, onPageChange) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `catalog-page-button ${className}`;
    button.textContent = label;
    if (isCurrent) {
        button.classList.add('is-current');
        button.setAttribute('aria-current', 'page');
    }
    button.addEventListener('click', () => onPageChange(page));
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

function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => resolve(reader.result));
        reader.addEventListener('error', reject);
        reader.readAsDataURL(file);
    });
}
