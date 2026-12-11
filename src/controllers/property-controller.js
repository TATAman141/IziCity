import * as properties from '../services/property-service.js';
import { HttpError } from '../utils/http-error.js';

const idOf = (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Invalid property id');
    return id;
};

export async function list(req, res) {
    res.json(await properties.list(req.query));
}

export async function listMine(req, res) {
    res.json(await properties.listMine(req.user.sub, req.query));
}

export async function validateBulk(req, res) {
    res.json(properties.validateBulk(req.body));
}

export async function createBulk(req, res) {
    const result = await properties.createBulk(req.body, req.user.sub);
    res.status(result.valid ? 201 : 400).json(result);
}

export async function get(req, res) {
    res.json(await properties.get(idOf(req)));
}

export async function create(req, res) {
    res.status(201).json(await properties.create(req.body, req.user.sub));
}

export async function update(req, res) {
    res.json(await properties.update(idOf(req), req.body, req.user));
}

export async function remove(req, res) {
    await properties.remove(idOf(req), req.user);
    res.status(200).json({ message: 'Property deleted' });
}
