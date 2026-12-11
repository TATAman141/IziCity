import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';

test('REST API authentication, CRUD, authorization, and error responses', async (t) => {
    const previousJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'api-integration-test-secret-at-least-32-characters';

    let server;
    let prisma;
    const testEmails = [];

    try {
        const [{ app }, prismaModule, argon2] = await Promise.all([
            import('../src/app.js'),
            import('../src/config/prisma.js'),
            import('argon2'),
        ]);
        prisma = prismaModule.prisma;
        server = app.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const baseUrl = `http://127.0.0.1:${server.address().port}`;
        const runId = randomUUID();
        const ownerEmail = `api-owner-${runId}@example.test`;
        const otherEmail = `api-other-${runId}@example.test`;
        const adminEmail = `api-admin-${runId}@example.test`;
        const secondaryAdminEmail = `api-secondary-admin-${runId}@example.test`;
        const businessEmail = `api-business-${runId}@example.test`;
        testEmails.push(ownerEmail, otherEmail, adminEmail, secondaryAdminEmail, businessEmail);

        async function request(path, { method = 'GET', token, body, rawBody, headers = {} } = {}) {
            const requestHeaders = { ...headers };
            if (token) requestHeaders.Authorization = `Bearer ${token}`;
            if (body !== undefined || rawBody !== undefined)
                requestHeaders['Content-Type'] = 'application/json';
            const response = await fetch(`${baseUrl}${path}`, {
                method,
                headers: requestHeaders,
                body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
            });
            const text = await response.text();
            return {
                status: response.status,
                body: text ? JSON.parse(text) : null,
            };
        }

        async function register(email, name) {
            return request('/api/auth/register', {
                method: 'POST',
                body: {
                    email,
                    name,
                    password: 'StrongPass123',
                    role: 'business',
                },
            });
        }

        const listing = (title) => ({
            title,
            description: 'API integration test property.',
            type: 'apartment',
            dealType: 'sale',
            city: 'Алматы',
            address: 'Тестовый район',
            price: 25000000,
            area: 60,
            rooms: 2,
            bathroom: 'separate',
            floor: 4,
            totalFloors: 9,
            balcony: 'loggia',
            renovation: 'euro',
            builtYear: 2018,
            hasParking: true,
            hasElevator: true,
            isFurnished: false,
            petsAllowed: null,
        });

        await t.test(
            'registers a user, rejects duplicates, and validates request bodies',
            async () => {
                const result = await register(ownerEmail, 'API Owner');
                assert.equal(result.status, 201);
                assert.equal(result.body.user.email, ownerEmail);
                assert.equal(result.body.user.role, 'user');
                assert.ok(result.body.token);
                assert.equal('passwordHash' in result.body.user, false);

                const duplicate = await register(ownerEmail, 'Duplicate User');
                assert.equal(duplicate.status, 409);

                const invalid = await request('/api/auth/register', {
                    method: 'POST',
                    body: {
                        email: 'not-an-email',
                        name: 'X',
                        password: 'short',
                    },
                });
                assert.equal(invalid.status, 400);

                const emptyBody = await request('/api/auth/login', {
                    method: 'POST',
                    body: {},
                });
                assert.equal(emptyBody.status, 400);

                const malformedJson = await request('/api/auth/login', {
                    method: 'POST',
                    rawBody: '{',
                });
                assert.equal(malformedJson.status, 400);
            },
        );

        let ownerToken;
        await t.test('logs in and rejects incorrect credentials', async () => {
            const result = await request('/api/auth/login', {
                method: 'POST',
                body: {
                    email: ownerEmail,
                    password: 'StrongPass123',
                },
            });
            assert.equal(result.status, 200);
            assert.equal(result.body.user.email, ownerEmail);
            ownerToken = result.body.token;

            const incorrectPassword = await request('/api/auth/login', {
                method: 'POST',
                body: {
                    email: ownerEmail,
                    password: 'IncorrectPass123',
                },
            });
            assert.equal(incorrectPassword.status, 401);
        });

        await t.test('requires authentication and validates property IDs', async () => {
            assert.equal((await request('/api/auth/me')).status, 401);
            assert.equal((await request('/api/auth/me', { token: 'invalid-token' })).status, 401);
            assert.equal(
                (
                    await request('/api/properties', {
                        method: 'POST',
                        body: listing('No token'),
                    })
                ).status,
                401,
            );
            assert.equal((await request('/api/properties/mine')).status, 401);
            assert.equal(
                (
                    await request('/api/properties/bulk/validate', {
                        method: 'POST',
                        body: { properties: [listing('Unauthorized')] },
                    })
                ).status,
                401,
            );
            assert.equal(
                (
                    await request('/api/properties/bulk/validate', {
                        method: 'POST',
                        token: ownerToken,
                        body: { properties: [listing('Forbidden')] },
                    })
                ).status,
                403,
            );
            assert.equal(
                (
                    await request('/api/properties/bulk', {
                        method: 'POST',
                        token: ownerToken,
                        body: { properties: [listing('Forbidden')] },
                    })
                ).status,
                403,
            );
            assert.equal(
                (await request('/api/auth/users?q=api', { token: ownerToken })).status,
                403,
            );
            assert.equal(
                (
                    await request('/api/auth/users/1/role', {
                        method: 'PATCH',
                        token: ownerToken,
                        body: { role: 'business' },
                    })
                ).status,
                403,
            );
            assert.equal(
                (
                    await request('/api/properties', {
                        method: 'POST',
                        token: ownerToken,
                        body: {},
                    })
                ).status,
                400,
            );
            assert.equal((await request('/api/properties/invalid')).status, 400);
            assert.equal((await request('/api/properties/2147483647')).status, 404);
            assert.equal((await request('/api/properties?hasParking=perhaps')).status, 400);
            assert.equal((await request(`/api/properties?q=${'x'.repeat(121)}`)).status, 400);
        });

        let ownerPropertyId;
        await t.test('creates and reads a property with its related owner', async () => {
            const other = await register(otherEmail, 'API Other');
            assert.equal(other.status, 201);
            const otherProperty = await request('/api/properties', {
                method: 'POST',
                token: other.body.token,
                body: listing('Other user property'),
            });
            assert.equal(otherProperty.status, 201);

            const created = await request('/api/properties', {
                method: 'POST',
                token: ownerToken,
                body: {
                    ...listing('Owner CRUD property'),
                    ownerId: other.body.user.id,
                },
            });
            assert.equal(created.status, 201);
            ownerPropertyId = created.body.id;
            assert.equal(created.body.ownerId, created.body.owner.id);
            assert.notEqual(created.body.ownerId, other.body.user.id);
            assert.equal(created.body.bathroom, 'separate');
            assert.equal(created.body.petsAllowed, null);
            assert.equal('passwordHash' in created.body.owner, false);

            const detail = await request(`/api/properties/${ownerPropertyId}`);
            assert.equal(detail.status, 200);
            assert.equal(detail.body.owner.email, ownerEmail);

            const list = await request(
                '/api/properties?bathroom=separate&hasParking=true&page=1&limit=100',
            );
            assert.equal(list.status, 200);
            assert.ok(list.body.items.some(({ id }) => id === ownerPropertyId));

            const search = await request('/api/properties?q=Owner%20CRUD&page=1&limit=100');
            assert.equal(search.status, 200);
            assert.ok(search.body.items.some(({ id }) => id === ownerPropertyId));

            const mine = await request(
                `/api/properties/mine?page=1&limit=100&userId=${other.body.user.id}`,
                {
                    token: ownerToken,
                },
            );
            assert.equal(mine.status, 200);
            assert.deepEqual(
                mine.body.items.map(({ id }) => id),
                [ownerPropertyId],
            );
            assert.equal(mine.body.pagination.total, 1);
        });

        await t.test(
            'returns 400 for invalid property data and 404 for missing records',
            async () => {
                const invalidCreate = await request('/api/properties', {
                    method: 'POST',
                    token: ownerToken,
                    body: {
                        ...listing('Invalid property'),
                        bathroom: 'unknown',
                    },
                });
                assert.equal(invalidCreate.status, 400);

                const invalidUpdate = await request(`/api/properties/${ownerPropertyId}`, {
                    method: 'PATCH',
                    token: ownerToken,
                    body: { floor: 10 },
                });
                assert.equal(invalidUpdate.status, 400);

                const missingUpdate = await request('/api/properties/2147483647', {
                    method: 'PATCH',
                    token: ownerToken,
                    body: { price: 20000000 },
                });
                assert.equal(missingUpdate.status, 404);

                const missingDelete = await request('/api/properties/2147483647', {
                    method: 'DELETE',
                    token: ownerToken,
                });
                assert.equal(missingDelete.status, 404);
            },
        );

        await t.test('prevents another user from updating or deleting the property', async () => {
            const otherLogin = await request('/api/auth/login', {
                method: 'POST',
                body: {
                    email: otherEmail,
                    password: 'StrongPass123',
                },
            });
            assert.equal(otherLogin.status, 200);

            const update = await request(`/api/properties/${ownerPropertyId}`, {
                method: 'PATCH',
                token: otherLogin.body.token,
                body: { price: 20000000 },
            });
            assert.equal(update.status, 403);

            const remove = await request(`/api/properties/${ownerPropertyId}`, {
                method: 'DELETE',
                token: otherLogin.body.token,
            });
            assert.equal(remove.status, 403);
        });

        await t.test('allows an owner to update and delete their property', async () => {
            const updated = await request(`/api/properties/${ownerPropertyId}`, {
                method: 'PATCH',
                token: ownerToken,
                body: {
                    price: 24000000,
                    floor: 5,
                },
            });
            assert.equal(updated.status, 200);
            assert.equal(updated.body.price, 24000000);
            assert.equal(updated.body.floor, 5);

            const ownedProperty = await request('/api/properties', {
                method: 'POST',
                token: ownerToken,
                body: listing('Owner deletion property'),
            });
            assert.equal(ownedProperty.status, 201);

            const removed = await request(`/api/properties/${ownedProperty.body.id}`, {
                method: 'DELETE',
                token: ownerToken,
            });
            assert.equal(removed.status, 200);
            assert.equal((await request(`/api/properties/${ownedProperty.body.id}`)).status, 404);
        });

        await t.test(
            'validates full bulk upload before transactionally importing as business',
            async () => {
                const business = await prisma.user.create({
                    data: {
                        email: businessEmail,
                        name: 'API Business',
                        role: 'business',
                        passwordHash: await argon2.hash('StrongPass123'),
                    },
                });
                const login = await request('/api/auth/login', {
                    method: 'POST',
                    body: {
                        email: businessEmail,
                        password: 'StrongPass123',
                    },
                });
                assert.equal(login.status, 200);
                assert.equal(login.body.user.role, 'business');

                const validPayload = {
                    properties: [listing('Bulk imported one'), listing('Bulk imported two')],
                };
                const validCheck = await request('/api/properties/bulk/validate', {
                    method: 'POST',
                    token: login.body.token,
                    body: validPayload,
                });
                assert.equal(validCheck.status, 200);
                assert.deepEqual(validCheck.body, {
                    valid: true,
                    count: 2,
                    errors: [],
                });
                assert.equal(await prisma.property.count({ where: { ownerId: business.id } }), 0);

                const invalidPayload = {
                    properties: [
                        listing('Invalid bulk listing'),
                        {
                            ...listing('Bad price'),
                            price: 0,
                        },
                    ],
                };
                const invalidCheck = await request('/api/properties/bulk/validate', {
                    method: 'POST',
                    token: login.body.token,
                    body: invalidPayload,
                });
                assert.equal(invalidCheck.status, 200);
                assert.equal(invalidCheck.body.valid, false);
                assert.deepEqual(
                    invalidCheck.body.errors.map(({ index }) => index),
                    [2],
                );
                assert.equal(await prisma.property.count({ where: { ownerId: business.id } }), 0);

                const invalidImport = await request('/api/properties/bulk', {
                    method: 'POST',
                    token: login.body.token,
                    body: invalidPayload,
                });
                assert.equal(invalidImport.status, 400);
                assert.deepEqual(
                    invalidImport.body.errors.map(({ index }) => index),
                    [2],
                );
                assert.equal(await prisma.property.count({ where: { ownerId: business.id } }), 0);

                const oversized = await request('/api/properties/bulk/validate', {
                    method: 'POST',
                    token: login.body.token,
                    body: { properties: Array.from({ length: 101 }, () => listing('Too many')) },
                });
                assert.equal(oversized.status, 400);

                const imported = await request('/api/properties/bulk', {
                    method: 'POST',
                    token: login.body.token,
                    body: validPayload,
                });
                assert.equal(imported.status, 201);
                assert.equal(imported.body.count, 2);
                assert.equal(imported.body.items.length, 2);
                assert.ok(imported.body.items.every(({ ownerId }) => ownerId === business.id));
                assert.equal(await prisma.property.count({ where: { ownerId: business.id } }), 2);
            },
        );

        await t.test('allows an administrator to update and delete any property', async () => {
            const admin = await prisma.user.create({
                data: {
                    email: adminEmail,
                    name: 'API Admin',
                    role: 'admin',
                    passwordHash: await argon2.hash('StrongPass123'),
                },
            });
            assert.equal(admin.role, 'admin');

            const login = await request('/api/auth/login', {
                method: 'POST',
                body: {
                    email: adminEmail,
                    password: 'StrongPass123',
                },
            });
            assert.equal(login.status, 200);
            assert.equal(login.body.user.role, 'admin');

            const owner = await prisma.user.findUnique({
                where: { email: ownerEmail },
                select: { id: true },
            });
            const foundUsers = await request(
                `/api/auth/users?q=${encodeURIComponent(ownerEmail)}`,
                { token: login.body.token },
            );
            assert.equal(foundUsers.status, 200);
            assert.equal(foundUsers.body.length, 1);
            assert.equal(foundUsers.body[0].email, ownerEmail);
            assert.equal('passwordHash' in foundUsers.body[0], false);

            const shortQuery = await request('/api/auth/users?q=a', { token: login.body.token });
            assert.equal(shortQuery.status, 400);

            const assigned = await request(`/api/auth/users/${owner.id}/role`, {
                method: 'PATCH',
                token: login.body.token,
                body: { role: 'business' },
            });
            assert.equal(assigned.status, 200);
            assert.equal(assigned.body.role, 'business');
            assert.equal('passwordHash' in assigned.body, false);
            assert.equal(
                (
                    await request('/api/properties/bulk/validate', {
                        method: 'POST',
                        token: ownerToken,
                        body: { properties: [listing('Role updated from database')] },
                    })
                ).status,
                200,
            );

            const invalidRole = await request(`/api/auth/users/${owner.id}/role`, {
                method: 'PATCH',
                token: login.body.token,
                body: { role: 'superadmin' },
            });
            assert.equal(invalidRole.status, 400);

            const selfRoleChange = await request(`/api/auth/users/${admin.id}/role`, {
                method: 'PATCH',
                token: login.body.token,
                body: { role: 'user' },
            });
            assert.equal(selfRoleChange.status, 403);

            const secondaryAdmin = await prisma.user.create({
                data: {
                    email: secondaryAdminEmail,
                    name: 'API Secondary Admin',
                    role: 'admin',
                    passwordHash: await argon2.hash('StrongPass123'),
                },
            });
            const secondaryLogin = await request('/api/auth/login', {
                method: 'POST',
                body: {
                    email: secondaryAdminEmail,
                    password: 'StrongPass123',
                },
            });
            assert.equal(secondaryLogin.status, 200);

            const demoted = await request(`/api/auth/users/${secondaryAdmin.id}/role`, {
                method: 'PATCH',
                token: login.body.token,
                body: { role: 'user' },
            });
            assert.equal(demoted.status, 200);
            assert.equal(demoted.body.role, 'user');
            assert.equal(
                (await request('/api/auth/users?q=api', { token: secondaryLogin.body.token }))
                    .status,
                403,
            );

            const updated = await request(`/api/properties/${ownerPropertyId}`, {
                method: 'PATCH',
                token: login.body.token,
                body: { price: 23000000 },
            });
            assert.equal(updated.status, 200);
            assert.equal(updated.body.price, 23000000);

            const removed = await request(`/api/properties/${ownerPropertyId}`, {
                method: 'DELETE',
                token: login.body.token,
            });
            assert.equal(removed.status, 200);
            assert.equal((await request(`/api/properties/${ownerPropertyId}`)).status, 404);
        });
    } finally {
        if (server) {
            const closed = new Promise((resolve, reject) => {
                server.close((error) => (error ? reject(error) : resolve()));
            });
            server.closeAllConnections();
            await closed;
        }
        if (prisma && testEmails.length) {
            await prisma.user.deleteMany({ where: { email: { in: testEmails } } });
            await prisma.$disconnect();
        }
        if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousJwtSecret;
    }
});
