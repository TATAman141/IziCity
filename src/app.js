import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth-routes.js';
import propertyRoutes from './routes/property-routes.js';
import { errorHandler } from './middleware/error-handler.js';
import { HttpError } from './utils/http-error.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../frontend');
app.use(express.static(frontendDir));
app.get('/login', (_req, res) => res.sendFile(path.join(frontendDir, 'pages/login/index.html')));
app.get('/register', (_req, res) => res.sendFile(path.join(frontendDir, 'pages/login/index.html')));
app.get('/account', (_req, res) =>
    res.sendFile(path.join(frontendDir, 'pages/account/index.html')),
);
app.get('/properties/new', (_req, res) =>
    res.sendFile(path.join(frontendDir, 'pages/property-create/index.html')),
);
app.get('/properties', (_req, res) =>
    res.sendFile(path.join(frontendDir, 'pages/properties/index.html')),
);
app.get('/properties/:id', (_req, res) =>
    res.sendFile(path.join(frontendDir, 'pages/property/index.html')),
);
app.get('/', (_req, res) => res.sendFile(path.join(frontendDir, 'pages/home/index.html')));
app.get('*path', (_req, _res, next) => next(new HttpError(404, 'Page not found')));
app.use((_req, _res, next) => next(new HttpError(404, 'Route not found')));
app.use(errorHandler);
