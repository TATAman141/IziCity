import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';

export function requireAuth(req, _res, next) {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return next(new HttpError(401, 'Authentication required'));
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch {
        return next(new HttpError(401, 'Invalid or expired token'));
    }
}

export function requireRole(...roles) {
    return async (req, _res, next) => {
        const userId = Number(req.user?.sub);
        if (!Number.isSafeInteger(userId) || userId < 1)
            return next(new HttpError(401, 'Invalid authentication token'));

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });
        if (!user) return next(new HttpError(401, 'User not found'));
        req.user.role = user.role;
        return roles.includes(user.role)
            ? next()
            : next(new HttpError(403, 'Insufficient permissions'));
    };
}
