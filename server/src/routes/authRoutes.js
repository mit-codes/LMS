import express  from 'express';
const router = express.Router();
import { loginUser, getMe, changePassword, forgotPassword, resetPassword, updateProfilePhoto, testEmail }  from '../controllers/authController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { uploadPhotoBuffer, handleUploadError } from '../middleware/uploadMiddleware.js';

router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.post("/me/photo", protect, uploadPhotoBuffer, handleUploadError, updateProfilePhoto);
router.post("/test-email", testEmail);

export default router;