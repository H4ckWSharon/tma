import express from 'express';
import { registerUser, loginUser, getMe, updateProfile, registerPushToken } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.patch('/profile', protect, updateProfile);
router.post('/push-token', protect, registerPushToken);

export default router;
