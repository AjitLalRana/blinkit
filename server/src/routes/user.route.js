import { Router } from 'express';
import {
    registerUser,
    verifyEmail,
    loginUser,
    refreshAccessToken,
    logoutUser,
    uploadAvatar,
    updateUserDetails,
    changePassword,
    updateUserPreferences,
    forgotPassword,
    resetPassword,
    verifyOTP,
    userProfile
} from '../controllers/user.controller.js';
import authMiddleware from '../middleware/auth.middleware.js';
import { createRateLimiter } from '../middleware/security.middleware.js';
import upload from '../middleware/multer.middleware.js';

const router = Router();

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 25,
    message: "Too many authentication attempts. Please wait 15 minutes."
});

router.post('/register', authLimiter, registerUser);
router.get('/verify-email', verifyEmail);
router.post('/login', authLimiter, loginUser);
router.post('/refresh-token', refreshAccessToken);
router.post('/logout', authMiddleware, logoutUser);
router.post('/avatar', authMiddleware, upload.single('avatar'), uploadAvatar);
router.put('/update-user', authMiddleware, updateUserDetails);
router.post('/change-password', authMiddleware, changePassword);
router.put('/preferences', authMiddleware, updateUserPreferences);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.get('/user-profile', authMiddleware, userProfile);

export default router;