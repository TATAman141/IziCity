import { Router } from 'express';
import {
    getProfile,
    login,
    register,
    searchUsers,
    updateAvatar,
    updateUserRole,
} from '../controllers/auth-controller.js';
import { requireJsonBody } from '../middleware/require-json-body.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.post('/register', requireJsonBody, register);
router.post('/login', requireJsonBody, login);
router.get('/me', requireAuth, getProfile);
router.patch('/me', requireAuth, requireJsonBody, updateAvatar);
router.get('/users', requireAuth, requireRole('admin'), searchUsers);
router.patch('/users/:id/role', requireAuth, requireRole('admin'), requireJsonBody, updateUserRole);
export default router;
