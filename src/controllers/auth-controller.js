import * as auth from '../services/auth-service.js';

export async function register(req, res) {
    res.status(201).json(await auth.register(req.body));
}

export async function login(req, res) {
    res.json(await auth.login(req.body));
}

export async function getProfile(req, res) {
    res.json(await auth.getProfile(req.user.sub));
}

export async function updateAvatar(req, res) {
    res.json(await auth.updateAvatar(req.user.sub, req.body.avatarUrl));
}

export async function searchUsers(req, res) {
    res.json(await auth.searchUsers(req.query.q));
}

export async function updateUserRole(req, res) {
    res.json(await auth.updateUserRole(req.params.id, req.body.role, req.user));
}
