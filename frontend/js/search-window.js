import { translate, t } from './i18n.js';

const fragmentUrl = new URL('../pages/partials/search-window.html', import.meta.url);

const locations = [
    {
        value: '',
        label: 'Весь Казахстан',
        districts: [],
    },
    {
        value: 'Алматы',
        label: 'Алматы',
        districts: [
            'Алатауский',
            'Алмалинский',
            'Ауэзовский',
            'Бостандыкский',
            'Жетысуский',
            'Медеуский',
            'Наурызбайский',
            'Турксибский',
        ],
    },
    {
        value: 'Астана',
        label: 'Астана',
        districts: ['Алматы', 'Байқоңыр', 'Есиль', 'Нура', 'Сарыарка', 'Сарайшык'],
    },
    {
        value: 'Шымкент',
        label: 'Шымкент',
        districts: ['Абайский', 'Аль-Фарабийский', 'Енбекшинский', 'Каратауский', 'Туранский'],
    },
    {
        value: 'Абайская область',
        label: 'Абай обл.',
        districts: [
            'Абайский',
            'Аягозский',
            'Бескарагайский',
            'Бородулихинский',
            'Жарминский',
            'Кокпектинский',
            'Маканчинский',
            'Урджарский',
        ],
    },
    {
        value: 'Акмолинская область',
        label: 'Акмолинская обл.',
        districts: [
            'Аршалынский',
            'Астраханский',
            'Атбасарский',
            'Бурабайский',
            'Буландынский',
            'Ерейментауский',
            'Есильский',
            'Жаксынский',
            'Зерендинский',
            'Коргалжынский',
            'Целиноградский',
            'Шортандинский',
        ],
    },
    {
        value: 'Актюбинская область',
        label: 'Актюбинская обл.',
        districts: [
            'Алгинский',
            'Айтекебийский',
            'Байганинский',
            'Каргалинский',
            'Хромтауский',
            'Мартукский',
            'Мугалжарский',
            'Темирский',
            'Кобдинский',
            'Шалкарский',
        ],
    },
    {
        value: 'Алматинская область',
        label: 'Алматинская обл.',
        districts: [
            'Балхашский',
            'Енбекшиказахский',
            'Илийский',
            'Карасайский',
            'Кегенский',
            'Райымбекский',
            'Талгарский',
            'Уйгурский',
            'Жамбылский',
        ],
    },
    {
        value: 'Атырауская область',
        label: 'Атырауская обл.',
        districts: [
            'Индерский',
            'Исатайский',
            'Кызылкогинский',
            'Курмангазинский',
            'Махамбетский',
            'Макатский',
            'Жылыойский',
        ],
    },
    {
        value: 'Восточно-Казахстанская область',
        label: 'Восточно-Казахстанская обл.',
        districts: [
            'Алтайский',
            'Глубоковский',
            'Катон-Карагайский',
            'Курчумский',
            'Маркакольский',
            'Самарский',
            'Уланский',
            'Улькен-Нарынский',
            'Шемонаихинский',
        ],
    },
    {
        value: 'Жамбылская область',
        label: 'Жамбылская обл.',
        districts: [
            'Байзакский',
            'Жуалынский',
            'Кордайский',
            'Меркенский',
            'Мойынкумский',
            'Сарысуский',
            'Таласский',
            'Т. Рыскулова',
            'Шуский',
        ],
    },
    {
        value: 'Жетысуская область',
        label: 'Жетысуская обл.',
        districts: [
            'Аксуский',
            'Алакольский',
            'Ескельдинский',
            'Каратальский',
            'Кербулакский',
            'Коксуский',
            'Панфиловский',
            'Саркандский',
        ],
    },
    {
        value: 'Западно-Казахстанская область',
        label: 'Западно-Казахстанская обл.',
        districts: [
            'Акжаикский',
            'Байтерекский',
            'Бокейординский',
            'Бурлинский',
            'Жанибекский',
            'Жангалинский',
            'Казталовский',
            'Сырымский',
            'Таскалинский',
            'Теректинский',
            'Чингирлауский',
        ],
    },
    {
        value: 'Карагандинская область',
        label: 'Карагандинская обл.',
        districts: [
            'Абайский',
            'Актогайский',
            'Бухар-Жырауский',
            'Каркаралинский',
            'Нуринский',
            'Осакаровский',
            'Шетский',
        ],
    },
    {
        value: 'Костанайская область',
        label: 'Костанайская обл.',
        districts: [
            'Алтынсаринский',
            'Амангельдинский',
            'Аулиекольский',
            'Денисовский',
            'Карабалыкский',
            'Карасуский',
            'Костанайский',
            'Мендыкаринский',
            'Наурзумский',
            'Сарыкольский',
            'Федоровский',
            'Житикаринский',
        ],
    },
    {
        value: 'Кызылординская область',
        label: 'Кызылординская обл.',
        districts: [
            'Аральский',
            'Жалагашский',
            'Жанакорганский',
            'Казалинский',
            'Кармакшинский',
            'Сырдарьинский',
            'Шиелийский',
        ],
    },
    {
        value: 'Мангистауская область',
        label: 'Мангистауская обл.',
        districts: [
            'Бейнеуский',
            'Каракиянский',
            'Мангистауский',
            'Мунайлинский',
            'Тупкараганский',
        ],
    },
    {
        value: 'Павлодарская область',
        label: 'Павлодарская обл.',
        districts: [
            'Актогайский',
            'Баянаульский',
            'Иртышский',
            'Теренкольский',
            'Аккулинский',
            'Майский',
            'Павлодарский',
            'Успенский',
            'Щербактинский',
        ],
    },
    {
        value: 'Северо-Казахстанская область',
        label: 'Северо-Казахстанская обл.',
        districts: [
            'Айыртауский',
            'Аккайынский',
            'Есильский',
            'Жамбылский',
            'Кызылжарский',
            'Магжана Жумабаева',
            'Мамлютский',
            'Тайыншинский',
            'Тимирязевский',
            'Уалихановский',
        ],
    },
    {
        value: 'Туркестанская область',
        label: 'Туркестанская обл.',
        districts: [
            'Байдибекский',
            'Казыгуртский',
            'Келесский',
            'Мактааральский',
            'Ордабасинский',
            'Отырарский',
            'Сайрамский',
            'Сарыагашский',
            'Сауранский',
            'Толебийский',
            'Тюлькубасский',
            'Шардаринский',
        ],
    },
    {
        value: 'Улытауская область',
        label: 'Ұлытау обл.',
        districts: ['Жанааркинский', 'Улытауский'],
    },
];

export async function mountSearchWindow(container, { values = {}, onSearch } = {}) {
    const response = await fetch(fragmentUrl);
    if (!response.ok) throw new Error(t('search.loadError'));

    const documentFragment = new DOMParser().parseFromString(await response.text(), 'text/html');
    const form = documentFragment.querySelector('[data-search-form]');
    container.replaceChildren(form);
    translate(form);

    const params = new URLSearchParams(values);
    for (const [name, value] of params) {
        if (form.elements[name] && !['city', 'district'].includes(name))
            form.elements[name].value = value;
    }
    form.elements.builtYearFrom.max = String(new Date().getFullYear());
    form.elements.builtYearTo.max = String(new Date().getFullYear());
    const advancedKeys = [
        'bathroom',
        'floor',
        'totalFloors',
        'balcony',
        'renovation',
        'builtYearFrom',
        'builtYearTo',
        'hasParking',
        'hasElevator',
        'isFurnished',
        'petsAllowed',
    ];
    form.querySelector('.advanced-filters').open = advancedKeys.some((key) => params.has(key));

    const dealType = params.get('dealType') || 'sale';
    form.querySelectorAll('[data-deal]').forEach((button) => {
        button.classList.toggle('selected', button.dataset.deal === dealType);
        button.addEventListener('click', () => {
            form.querySelectorAll('[data-deal]').forEach((tab) =>
                tab.classList.toggle('selected', tab === button),
            );
        });
    });

    mountLocationPicker(form, {
        city: params.get('city') || '',
        district: params.get('district') || '',
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const filters = Object.fromEntries(new FormData(form));
        filters.dealType = form.querySelector('[data-deal].selected').dataset.deal;
        filters.priceFrom = digitsOnly(filters.priceFrom || '');
        filters.priceTo = digitsOnly(filters.priceTo || '');
        onSearch(filters);
    });

    return form;
}

function mountLocationPicker(form, initial) {
    const dialog = form.querySelector('[data-location-dialog]');
    const trigger = form.querySelector('[data-location-open]');
    const summary = form.querySelector('[data-location-summary]');
    const query = form.querySelector('[data-location-query]');
    const cityInput = form.elements.city;
    const districtInput = form.elements.district;
    const cityList = form.querySelector('[data-city-list]');
    const districtList = form.querySelector('[data-district-list]');
    let selectedCity = initial.city;
    let selectedDistrict = initial.district;
    let pendingCity = selectedCity;
    let pendingDistrict = selectedDistrict;

    function matchingLocation(cityValue) {
        const location = locations.find(({ value }) => value === cityValue);
        if (location) return location;
        return {
            value: cityValue,
            label: cityValue,
            districts: pendingDistrict ? [pendingDistrict] : [],
        };
    }

    function updateSummary() {
        const city = matchingLocation(selectedCity);
        const districtLabel = selectedDistrict
            ? `${selectedDistrict} ${t('search.districtSuffix')}`
            : t('search.allDistricts');
        summary.textContent =
            selectedCity || selectedDistrict
                ? `${city.label} · ${districtLabel}`
                : t('search.allKazakhstan');
        cityInput.value = selectedCity;
        districtInput.value = selectedDistrict;
    }

    function render() {
        const term = query.value.trim().toLocaleLowerCase('ru-RU');
        const cityOptions = locations.filter(({ label }) =>
            label.toLocaleLowerCase('ru-RU').includes(term),
        );
        cityList.replaceChildren(
            ...cityOptions.map((location) =>
                createOption({
                    label: location.label,
                    selected: location.value === pendingCity,
                    onClick: () => {
                        pendingCity = location.value;
                        pendingDistrict = '';
                        query.value = '';
                        render();
                    },
                }),
            ),
        );

        const currentLocation = matchingLocation(pendingCity);
        const districtOptions = [
            {
                value: '',
                label: t('search.allDistricts'),
            },
            ...currentLocation.districts.map((district) => ({
                value: district,
                label: `${district} ${t('search.districtSuffix')}`,
            })),
        ];
        if (pendingDistrict && !districtOptions.some(({ value }) => value === pendingDistrict)) {
            districtOptions.push({
                value: pendingDistrict,
                label: pendingDistrict,
            });
        }
        if (
            term &&
            !currentLocation.label.toLocaleLowerCase('ru-RU').includes(term) &&
            !districtOptions.some(({ label }) => label.toLocaleLowerCase('ru-RU').includes(term))
        ) {
            districtOptions.push({
                value: query.value.trim(),
                label: t('search.searchFor', { value: query.value.trim() }),
            });
        }
        const visibleDistricts = districtOptions.filter(({ label }) =>
            label.toLocaleLowerCase('ru-RU').includes(term),
        );
        districtList.replaceChildren(
            ...visibleDistricts.map((district) =>
                createOption({
                    label: district.label,
                    selected: district.value === pendingDistrict,
                    onClick: () => {
                        pendingDistrict = district.value;
                        render();
                    },
                }),
            ),
        );
        if (!visibleDistricts.length) {
            const empty = document.createElement('p');
            empty.className = 'location-empty';
            empty.textContent = t('search.noDistricts');
            districtList.append(empty);
        }
    }

    trigger.addEventListener('click', () => {
        pendingCity = selectedCity;
        pendingDistrict = selectedDistrict;
        query.value = '';
        render();
        dialog.showModal();
        query.focus();
    });
    query.addEventListener('input', render);
    form.querySelector('[data-location-confirm]').addEventListener('click', () => {
        selectedCity = pendingCity;
        selectedDistrict = pendingDistrict;
        updateSummary();
        dialog.close();
    });
    form.querySelector('[data-location-cancel]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });

    updateSummary();
}

function createOption({ label, selected, onClick }) {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'location-option';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(selected));
    option.classList.toggle('is-selected', selected);
    option.textContent = label;
    option.addEventListener('click', onClick);
    return option;
}

function digitsOnly(value) {
    return String(value).replace(/\D/g, '');
}
