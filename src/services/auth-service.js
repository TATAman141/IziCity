import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';

const publicUser = ({ passwordHash, ...user }) => user;
const profileFields = {
    id: true,
    email: true,
    name: true,
    role: true,
    avatarUrl: true,
    createdAt: true,
    updatedAt: true,
};
const roleUserFields = {
    id: true,
    email: true,
    name: true,
    role: true,
};
const userRoles = ['user', 'business', 'admin'];
const maxAvatarBytes = 512 * 1024;

export async function register({ email, name, password }) {
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email))
        throw new HttpError(400, 'Valid email is required');
    if (typeof name !== 'string' || name.trim().length < 2)
        throw new HttpError(400, 'Name must contain at least 2 characters');
    if (typeof password !== 'string' || password.length < 8)
        throw new HttpError(400, 'Password must contain at least 8 characters');
    const user = await prisma.user.create({
        data: {
            email: email.trim().toLowerCase(),
            name: name.trim(),
            passwordHash: await argon2.hash(password),
        },
    });
    return {
        user: publicUser(user),
        token: issueToken(user),
    };
}

export async function login({ email, password }) {
    if (typeof email !== 'string' || typeof password !== 'string')
        throw new HttpError(400, 'Email and password are required');
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user || !(await argon2.verify(user.passwordHash, password)))
        throw new HttpError(401, 'Invalid email or password');
    return {
        user: publicUser(user),
        token: issueToken(user),
    };
}

export async function getProfile(userId) {
    const id = Number(userId);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(401, 'Invalid authentication token');
    const user = await prisma.user.findUnique({
        where: { id },
        select: profileFields,
    });
    if (!user) throw new HttpError(404, 'User not found');
    return user;
}

export async function updateAvatar(userId, avatarUrl) {
    const id = Number(userId);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(401, 'Invalid authentication token');
    if (avatarUrl !== null && typeof avatarUrl !== 'string')
        throw new HttpError(400, 'avatarUrl must be an image data URL or null');
    if (typeof avatarUrl === 'string') validateAvatar(avatarUrl);

    return prisma.user.update({
        where: { id },
        data: { avatarUrl },
        select: profileFields,
    });
}

export async function searchUsers(query) {
    if (typeof query !== 'string' || query.trim().length < 2) {
        throw new HttpError(400, 'Search query must contain at least 2 characters');
    }
    const search = query.trim().slice(0, 100);
    return prisma.user.findMany({
        where: {
            OR: [
                {
                    email: {
                        contains: search,
                        mode: 'insensitive',
                    },
                },
                {
                    name: {
                        contains: search,
                        mode: 'insensitive',
                    },
                },
            ],
        },
        select: roleUserFields,
        orderBy: { email: 'asc' },
        take: 20,
    });
}

export async function updateUserRole(userId, role, actor) {
    const id = Number(userId);
    if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid user id');
    if (!userRoles.includes(role)) throw new HttpError(400, 'Invalid user role');
    if (id === Number(actor.sub)) throw new HttpError(403, 'You cannot change your own role');

    const target = await prisma.user.findUnique({
        where: { id },
        select: roleUserFields,
    });
    if (!target) throw new HttpError(404, 'User not found');
    if (target.role === role) return target;

    if (target.role === 'admin' && role !== 'admin') {
        const adminCount = await prisma.user.count({ where: { role: 'admin' } });
        if (adminCount <= 1) throw new HttpError(409, 'The last administrator cannot be demoted');
    }

    return prisma.user.update({
        where: { id },
        data: { role },
        select: roleUserFields,
    });
}

function validateAvatar(avatarUrl) {
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(avatarUrl);
    if (!match) throw new HttpError(400, 'Avatar must be a PNG, JPEG, or WebP image');

    const [, contentType, encoded] = match;
    const image = Buffer.from(encoded, 'base64');
    if (image.length === 0 || image.length > maxAvatarBytes) {
        throw new HttpError(400, 'Avatar image must be smaller than 512 KB');
    }

    const isPng =
        contentType === 'image/png' &&
        image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJpeg =
        contentType === 'image/jpeg' && image[0] === 255 && image[1] === 216 && image[2] === 255;
    const isWebp =
        contentType === 'image/webp' &&
        image.toString('ascii', 0, 4) === 'RIFF' &&
        image.toString('ascii', 8, 12) === 'WEBP';
    if (!isPng && !isJpeg && !isWebp)
        throw new HttpError(400, 'Avatar content does not match its image type');
}

function issueToken(user) {
    return jwt.sign(
        {
            sub: user.id,
            role: user.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
    );
}
