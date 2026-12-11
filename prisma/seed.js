import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const hash = await argon2.hash('Admin12345!');
await prisma.user.upsert({
    where: { email: 'admin@izicity.local' },
    update: {},
    create: {
        email: 'admin@izicity.local',
        name: 'iziCity Admin',
        role: 'admin',
        passwordHash: hash,
    },
});
await prisma.user.upsert({
    where: { email: 'business@izicity.local' },
    update: {},
    create: {
        email: 'business@izicity.local',
        name: 'iziCity Business',
        role: 'business',
        passwordHash: hash,
    },
});
const demoOwner = await prisma.user.upsert({
    where: { email: 'demo@izicity.local' },
    update: {},
    create: {
        email: 'demo@izicity.local',
        name: 'iziCity Demo',
        role: 'user',
        passwordHash: hash,
    },
});
const existingDemos = await prisma.property.count({ where: { ownerId: demoOwner.id } });
if (existingDemos === 0) {
    await prisma.property.createMany({
        data: [
            {
                title: 'Квартира у Ботанического сада',
                description:
                    'Светлая двухкомнатная квартира с видом на горы и развитой инфраструктурой рядом.',
                type: 'apartment',
                dealType: 'sale',
                city: 'Алматы',
                address: 'Бостандыкский район',
                price: 48500000,
                area: 62,
                rooms: 2,
                bathroom: 'separate',
                floor: 5,
                totalFloors: 12,
                balcony: 'loggia',
                renovation: 'euro',
                builtYear: 2018,
                hasParking: true,
                hasElevator: true,
                isFurnished: false,
                petsAllowed: null,
                imageUrl:
                    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
                ownerId: demoOwner.id,
            },
            {
                title: 'Уютная квартира в Алмалинском районе',
                description:
                    'Компактная квартира с современной кухней. Рядом магазины, кафе и общественный транспорт.',
                type: 'apartment',
                dealType: 'sale',
                city: 'Алматы',
                address: 'Алмалинский район',
                price: 36900000,
                area: 43,
                rooms: 1,
                bathroom: 'shared',
                floor: 2,
                totalFloors: 5,
                balcony: 'balcony',
                renovation: 'cosmetic',
                builtYear: 1986,
                hasParking: false,
                hasElevator: false,
                isFurnished: true,
                petsAllowed: null,
                imageUrl:
                    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
                ownerId: demoOwner.id,
            },
            {
                title: 'Просторная квартира с панорамным видом',
                description: 'Три комнаты, большие окна и удобная планировка в тихом квартале.',
                type: 'apartment',
                dealType: 'sale',
                city: 'Алматы',
                address: 'Медеуский район',
                price: 74000000,
                area: 89,
                rooms: 3,
                bathroom: 'separate',
                floor: 14,
                totalFloors: 20,
                balcony: 'loggia',
                renovation: 'designer',
                builtYear: 2022,
                hasParking: true,
                hasElevator: true,
                isFurnished: true,
                petsAllowed: null,
                imageUrl:
                    'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85',
                ownerId: demoOwner.id,
            },
            {
                title: 'Загородный дом с участком',
                description: 'Семейный дом с просторной гостиной, парковкой и зелёным участком.',
                type: 'house',
                dealType: 'sale',
                city: 'Алматы',
                address: 'Наурызбайский район',
                price: 96000000,
                area: 168,
                rooms: 4,
                bathroom: 'separate',
                floor: 1,
                totalFloors: 2,
                balcony: 'none',
                renovation: 'cosmetic',
                builtYear: 2010,
                hasParking: true,
                hasElevator: false,
                isFurnished: false,
                petsAllowed: true,
                imageUrl:
                    'https://images.unsplash.com/photo-1600596374209-ef4b7f3f5c7d?auto=format&fit=crop&w=900&q=85',
                ownerId: demoOwner.id,
            },
            {
                title: 'Квартира рядом с метро в аренду',
                description:
                    'Меблированная квартира для долгосрочной аренды. Можно заселяться сразу.',
                type: 'apartment',
                dealType: 'rent',
                city: 'Алматы',
                address: 'Алмалинский район',
                price: 320000,
                area: 43,
                rooms: 1,
                bathroom: 'shared',
                floor: 3,
                totalFloors: 5,
                balcony: 'balcony',
                renovation: 'euro',
                builtYear: 2005,
                hasParking: false,
                hasElevator: false,
                isFurnished: true,
                petsAllowed: true,
                imageUrl:
                    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
                ownerId: demoOwner.id,
            },
            {
                title: 'Семейная квартира с видом на горы',
                description: 'Две комнаты, оборудованная кухня и закрытый двор. Аренда помесячно.',
                type: 'apartment',
                dealType: 'rent',
                city: 'Алматы',
                address: 'Бостандыкский район',
                price: 550000,
                area: 68,
                rooms: 2,
                bathroom: 'separate',
                floor: 8,
                totalFloors: 16,
                balcony: 'loggia',
                renovation: 'designer',
                builtYear: 2021,
                hasParking: true,
                hasElevator: true,
                isFurnished: true,
                petsAllowed: false,
                imageUrl:
                    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
                ownerId: demoOwner.id,
            },
        ],
    });
}

const demoPropertiesAfterSeed = await prisma.property.count({ where: { ownerId: demoOwner.id } });
if (demoPropertiesAfterSeed < 46) {
    const cities = [
        [
            'Алматы',
            ['Бостандыкский район', 'Алмалинский район', 'Медеуский район', 'Ауэзовский район'],
        ],
        ['Астана', ['Есильский район', 'Алматинский район', 'Сарыаркинский район']],
        ['Шымкент', ['Абайский район', 'Каратауский район', 'Туранский район']],
    ];
    const types = [
        ['apartment', 'Квартира'],
        ['house', 'Дом'],
        ['commercial', 'Коммерческое помещение'],
        ['land', 'Участок'],
        ['new_building', 'Новостройка'],
    ];
    const countToCreate = 46 - demoPropertiesAfterSeed;
    await prisma.property.createMany({
        data: Array.from({ length: countToCreate }, (_, index) => {
            const city = cities[index % cities.length];
            const type = types[index % types.length];
            const isRent = index % 4 === 0;
            return {
                title: `Тестовый объект №${index + 1} — ${type[1]}`,
                description: `Демонстрационное объявление для проверки каталога и пагинации. Объект №${index + 1}.`,
                type: type[0],
                dealType: isRent ? 'rent' : 'sale',
                city: city[0],
                address: city[1][index % city[1].length],
                price: isRent ? 180000 + (index % 8) * 35000 : 18000000 + (index % 10) * 4200000,
                area: 35 + (index % 12) * 9,
                rooms: type[0] === 'land' ? null : 1 + (index % 4),
                bathroom: type[0] === 'land' ? null : index % 2 === 0 ? 'shared' : 'separate',
                floor: type[0] === 'land' ? null : 1 + (index % 12),
                totalFloors: type[0] === 'land' ? null : 12,
                balcony: type[0] === 'land' ? null : ['none', 'balcony', 'loggia'][index % 3],
                renovation: ['none', 'cosmetic', 'euro', 'designer'][index % 4],
                builtYear: 1990 + (index % 35),
                hasParking: index % 2 === 0,
                hasElevator: type[0] === 'land' ? false : index % 2 === 0,
                isFurnished: isRent ? index % 2 === 0 : false,
                petsAllowed: isRent ? index % 3 !== 0 : null,
                imageUrl: null,
                ownerId: demoOwner.id,
            };
        }),
    });
}
const unfeaturedDemoProperties = await prisma.property.findMany({
    where: {
        ownerId: demoOwner.id,
        title: { startsWith: 'Тестовый объект №' },
        bathroom: null,
        floor: null,
        totalFloors: null,
        balcony: null,
        renovation: null,
        builtYear: null,
        hasParking: null,
        hasElevator: null,
        isFurnished: null,
        petsAllowed: null,
    },
    select: {
        id: true,
        type: true,
        dealType: true,
    },
});
for (const [index, property] of unfeaturedDemoProperties.entries()) {
    const isLand = property.type === 'land';
    await prisma.property.update({
        where: { id: property.id },
        data: {
            bathroom: isLand ? null : index % 2 === 0 ? 'shared' : 'separate',
            floor: isLand ? null : 1 + (index % 12),
            totalFloors: isLand ? null : 12,
            balcony: isLand ? null : ['none', 'balcony', 'loggia'][index % 3],
            renovation: ['none', 'cosmetic', 'euro', 'designer'][index % 4],
            builtYear: 1990 + (index % 35),
            hasParking: index % 2 === 0,
            hasElevator: !isLand && index % 2 === 0,
            isFurnished: property.dealType === 'rent' && index % 2 === 0,
            petsAllowed: property.dealType === 'rent' ? index % 3 !== 0 : null,
        },
    });
}
await prisma.$disconnect();
console.log(
    'Seed complete. Demo accounts: admin@izicity.local, business@izicity.local, demo@izicity.local / Admin12345!',
);
