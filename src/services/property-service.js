import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';

const types = ['apartment', 'house', 'commercial', 'land', 'new_building'];
const dealTypes = ['sale', 'rent'];
const bathrooms = ['shared', 'separate'];
const balconies = ['none', 'balcony', 'loggia'];
const renovations = ['none', 'cosmetic', 'euro', 'designer'];
const featureEnums = {
    bathroom: bathrooms,
    balcony: balconies,
    renovation: renovations,
};
const featureBooleans = ['hasParking', 'hasElevator', 'isFurnished', 'petsAllowed'];
const featureIntegers = ['floor', 'totalFloors', 'builtYear'];
const propertyFields = [
    'title',
    'description',
    'type',
    'dealType',
    'city',
    'address',
    'price',
    'area',
    'rooms',
    'imageUrl',
    ...Object.keys(featureEnums),
    ...featureBooleans,
    ...featureIntegers,
];
const defaultPageSize = 20;
const maxPageSize = 100;
const maxBulkSize = 100;

function validate(data, partial = false) {
    const required = [
        'title',
        'description',
        'type',
        'dealType',
        'city',
        'address',
        'price',
        'area',
    ];
    if (!partial && required.some((key) => data[key] === undefined))
        throw new HttpError(400, 'Missing required property fields');
    for (const key of ['title', 'description', 'city', 'address']) {
        if (data[key] !== undefined && (typeof data[key] !== 'string' || !data[key].trim()))
            throw new HttpError(400, `${key} must be a non-empty string`);
    }
    if (data.type !== undefined && !types.includes(data.type))
        throw new HttpError(400, 'Invalid property type');
    if (data.dealType !== undefined && !dealTypes.includes(data.dealType))
        throw new HttpError(400, 'Invalid deal type');
    for (const key of ['price', 'area'])
        if (data[key] !== undefined && (!Number.isFinite(data[key]) || data[key] <= 0))
            throw new HttpError(400, `${key} must be a positive number`);
    if (
        data.rooms !== undefined &&
        data.rooms !== null &&
        (!Number.isInteger(data.rooms) || data.rooms < 0)
    )
        throw new HttpError(400, 'rooms must be a non-negative integer');
    if (data.imageUrl !== undefined && data.imageUrl !== null && typeof data.imageUrl !== 'string')
        throw new HttpError(400, 'imageUrl must be a string');
    for (const [key, values] of Object.entries(featureEnums)) {
        if (data[key] !== undefined && data[key] !== null && !values.includes(data[key]))
            throw new HttpError(400, `Invalid ${key}`);
    }
    for (const key of featureIntegers) {
        const minimum = key === 'floor' ? 0 : 1;
        if (
            data[key] !== undefined &&
            data[key] !== null &&
            (!Number.isSafeInteger(data[key]) || data[key] < minimum || data[key] > 2147483647)
        ) {
            throw new HttpError(
                400,
                `${key} must be a valid ${key === 'floor' ? 'non-negative' : 'positive'} integer`,
            );
        }
    }
    if (data.builtYear != null && data.builtYear > new Date().getFullYear())
        throw new HttpError(400, 'builtYear cannot be in the future');
    for (const key of featureBooleans) {
        if (data[key] !== undefined && data[key] !== null && typeof data[key] !== 'boolean')
            throw new HttpError(400, `${key} must be a boolean`);
    }
    validateFloor(data.floor, data.totalFloors);
    return Object.fromEntries(Object.entries(data).filter(([key]) => propertyFields.includes(key)));
}

export async function list(query) {
    const where = {};
    if (query.q !== undefined) {
        const search = String(query.q).trim();
        if (search.length > 120)
            throw new HttpError(400, 'Search query must not exceed 120 characters');
        if (search) {
            where.OR = ['title', 'description', 'city', 'address'].map((field) => ({
                [field]: {
                    contains: search,
                    mode: 'insensitive',
                },
            }));
        }
    }
    if (query.city)
        where.city = {
            contains: String(query.city),
            mode: 'insensitive',
        };
    if (query.district)
        where.address = {
            contains: String(query.district),
            mode: 'insensitive',
        };
    if (query.type) {
        if (!types.includes(query.type)) throw new HttpError(400, 'Invalid property type');
        where.type = query.type;
    }
    if (query.dealType) {
        if (!dealTypes.includes(query.dealType)) throw new HttpError(400, 'Invalid deal type');
        where.dealType = query.dealType;
    }
    for (const [key, values] of Object.entries(featureEnums)) {
        if (query[key] !== undefined && query[key] !== '') {
            if (!values.includes(query[key])) throw new HttpError(400, `Invalid ${key}`);
            where[key] = query[key];
        }
    }
    for (const key of featureBooleans) {
        if (query[key] !== undefined && query[key] !== '')
            where[key] = queryBoolean(query[key], key);
    }
    for (const key of ['floor', 'totalFloors']) {
        if (query[key] !== undefined && query[key] !== '') {
            const value = Number(query[key]);
            if (
                !Number.isSafeInteger(value) ||
                value < (key === 'floor' ? 0 : 1) ||
                value > 2147483647
            ) {
                throw new HttpError(400, `${key} must be a valid integer`);
            }
            where[key] = value;
        }
    }
    const builtYear = {};
    for (const [queryKey, whereKey] of [
        ['builtYearFrom', 'gte'],
        ['builtYearTo', 'lte'],
    ]) {
        if (query[queryKey] !== undefined && query[queryKey] !== '') {
            const value = Number(query[queryKey]);
            if (!Number.isSafeInteger(value) || value < 1800 || value > new Date().getFullYear())
                throw new HttpError(400, `${queryKey} must be a valid year`);
            builtYear[whereKey] = value;
        }
    }
    if (
        builtYear.gte !== undefined &&
        builtYear.lte !== undefined &&
        builtYear.gte > builtYear.lte
    ) {
        throw new HttpError(400, 'builtYearFrom must not exceed builtYearTo');
    }
    if (Object.keys(builtYear).length) where.builtYear = builtYear;
    const price = {};
    if (query.priceFrom !== undefined) {
        const value = Number(query.priceFrom);
        if (!Number.isFinite(value) || value < 0)
            throw new HttpError(400, 'priceFrom must be a non-negative number');
        price.gte = value;
    }
    if (query.priceTo !== undefined) {
        const value = Number(query.priceTo);
        if (!Number.isFinite(value) || value < 0)
            throw new HttpError(400, 'priceTo must be a non-negative number');
        price.lte = value;
    }
    if (Object.keys(price).length) where.price = price;
    if (query.rooms !== undefined) {
        const rooms = Number(query.rooms);
        if (!Number.isInteger(rooms) || rooms < 0)
            throw new HttpError(400, 'rooms must be a non-negative integer');
        where.rooms = rooms;
    }

    const pagination = readPagination(query);
    const findOptions = {
        where,
        include: {
            owner: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    };

    if (!pagination) return prisma.property.findMany(findOptions);

    const total = await prisma.property.count({ where });
    const totalPages = Math.ceil(total / pagination.limit);
    const page = totalPages ? Math.min(pagination.page, totalPages) : 1;
    const items = await prisma.property.findMany({
        ...findOptions,
        skip: (page - 1) * pagination.limit,
        take: pagination.limit,
    });

    return {
        items,
        pagination: {
            page,
            limit: pagination.limit,
            total,
            totalPages,
        },
    };
}

export async function listMine(userId, query) {
    const ownerId = Number(userId);
    if (!Number.isSafeInteger(ownerId) || ownerId < 1)
        throw new HttpError(401, 'Invalid authentication token');
    const pagination = readPagination({
        page: query.page ?? 1,
        limit: query.limit ?? 10,
    });
    const where = { ownerId };
    const [total, items] = await Promise.all([
        prisma.property.count({ where }),
        prisma.property.findMany({
            where,
            include: {
                owner: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            skip: (pagination.page - 1) * pagination.limit,
            take: pagination.limit,
        }),
    ]);
    const totalPages = Math.ceil(total / pagination.limit);
    const page = totalPages ? Math.min(pagination.page, totalPages) : 1;
    const currentItems =
        page === pagination.page
            ? items
            : await prisma.property.findMany({
                  where,
                  include: {
                      owner: {
                          select: {
                              id: true,
                              name: true,
                          },
                      },
                  },
                  orderBy: { createdAt: 'desc' },
                  skip: (page - 1) * pagination.limit,
                  take: pagination.limit,
              });

    return {
        items: currentItems,
        pagination: {
            page,
            limit: pagination.limit,
            total,
            totalPages,
        },
    };
}

export function validateBulk(data) {
    const entries = readBulkEntries(data);
    const errors = [];
    entries.forEach((entry, index) => {
        try {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
                throw new HttpError(400, 'Listing must be a JSON object');
            }
            validate(entry);
        } catch (error) {
            if (!(error instanceof HttpError) || error.status !== 400) throw error;
            errors.push({
                index: index + 1,
                message: error.message,
            });
        }
    });
    return {
        valid: errors.length === 0,
        count: entries.length,
        errors,
    };
}

export async function createBulk(data, userId) {
    const validation = validateBulk(data);
    if (!validation.valid) return validation;

    const entries = readBulkEntries(data);
    const items = await prisma.$transaction(
        entries.map((entry) =>
            prisma.property.create({
                data: {
                    ...validate(entry),
                    ownerId: userId,
                },
                include: {
                    owner: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            }),
        ),
    );
    return {
        valid: true,
        count: items.length,
        items,
    };
}

function readBulkEntries(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.properties)) {
        throw new HttpError(400, 'Request must contain a properties array');
    }
    if (data.properties.length === 0) throw new HttpError(400, 'At least one listing is required');
    if (data.properties.length > maxBulkSize)
        throw new HttpError(400, `A bulk upload cannot exceed ${maxBulkSize} listings`);
    return data.properties;
}

function readPagination(query) {
    if (query.page === undefined && query.limit === undefined) return null;

    const page = positiveInteger(query.page ?? 1, 'page');
    const limit = positiveInteger(query.limit ?? defaultPageSize, 'limit');
    if (limit > maxPageSize) throw new HttpError(400, `limit must not exceed ${maxPageSize}`);
    return {
        page,
        limit,
    };
}

function positiveInteger(value, name) {
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 1)
        throw new HttpError(400, `${name} must be a positive integer`);
    return number;
}

export async function get(id) {
    const property = await prisma.property.findUnique({
        where: { id },
        include: {
            owner: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatarUrl: true,
                },
            },
        },
    });
    if (!property) throw new HttpError(404, 'Property not found');
    return property;
}

export async function create(data, userId) {
    return prisma.property.create({
        data: {
            ...validate(data),
            ownerId: userId,
        },
        include: {
            owner: {
                select: {
                    id: true,
                    name: true,
                    avatarUrl: true,
                },
            },
        },
    });
}

export async function update(id, data, user) {
    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, 'Property not found');
    if (user.role !== 'admin' && existing.ownerId !== user.sub)
        throw new HttpError(403, 'You can edit only your own properties');
    const validated = validate(data, true);
    validateFloor(
        validated.floor === undefined ? existing.floor : validated.floor,
        validated.totalFloors === undefined ? existing.totalFloors : validated.totalFloors,
    );
    return prisma.property.update({
        where: { id },
        data: validated,
        include: {
            owner: {
                select: {
                    id: true,
                    name: true,
                    avatarUrl: true,
                },
            },
        },
    });
}

export async function remove(id, user) {
    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, 'Property not found');
    if (user.role !== 'admin' && existing.ownerId !== user.sub)
        throw new HttpError(403, 'You can delete only your own properties');
    await prisma.property.delete({ where: { id } });
}

function validateFloor(floor, totalFloors) {
    if (floor != null && totalFloors != null && floor > totalFloors) {
        throw new HttpError(400, 'floor cannot exceed totalFloors');
    }
}

function queryBoolean(value, name) {
    if (value === 'true') return true;
    if (value === 'false') return false;
    throw new HttpError(400, `${name} must be true or false`);
}
