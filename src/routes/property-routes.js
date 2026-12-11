import { Router } from 'express';
import * as controller from '../controllers/property-controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { requireJsonBody } from '../middleware/require-json-body.js';

const router = Router();
router.get(
    '/',
    controller.list
);
router.get(
    '/mine',
    requireAuth,
    requireRole('user', 'business', 'admin'),
    controller.listMine
);
router.post(
    '/bulk/validate',
    requireAuth,
    requireRole('business', 'admin'),
    requireJsonBody,
    controller.validateBulk,
);
router.post(
    '/bulk',
    requireAuth,
    requireRole('business', 'admin'),
    requireJsonBody,
    controller.createBulk,
);
router.get('/:id', controller.get);
router.post(
    '/',
    requireAuth,
    requireRole('user', 'business', 'admin'),
    requireJsonBody,
    controller.create,
);
router.patch(
    '/:id',
    requireAuth,
    requireRole('user', 'business', 'admin'),
    requireJsonBody,
    controller.update,
);
router.delete('/:id', requireAuth, requireRole('user', 'business', 'admin'), controller.remove);
export default router;
