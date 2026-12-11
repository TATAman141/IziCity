import { HttpError } from '../utils/http-error.js';

export function requireJsonBody(req, _res, next) {
    const isJson = req.is('application/json') || req.is('application/*+json');
    const isObject =
        req.body !== null &&
        typeof req.body === 'object' &&
        !Array.isArray(req.body) &&
        Object.keys(req.body).length > 0;

    if (!isJson || !isObject) {
        return next(new HttpError(400, 'Request body must be a JSON object'));
    }

    return next();
}
