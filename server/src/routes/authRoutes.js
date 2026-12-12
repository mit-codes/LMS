import express  from 'express';
const router = express.Router();
import { loginUser, getMe, changePassword, forgotPassword, validateResetToken, resetPassword, updateProfilePhoto, testEmail }  from '../controllers/authController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly } from '../middleware/roleMiddleware.js';
import { uploadPhotoBuffer, handleUploadError } from '../middleware/uploadMiddleware.js';

router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);
router.post("/forgot-password", forgotPassword);
router.get("/reset-password/:token/validate", validateResetToken);
router.post("/reset-password/:token", resetPassword);
router.post("/me/photo", protect, uploadPhotoBuffer, handleUploadError, updateProfilePhoto);
router.post("/test-email", protect, allowOnly("admin"), testEmail);

export default router;