import express  from 'express';
const router = express.Router();
import { loginUser, getMe, changePassword, forgotPassword, resetPassword }  from '../controllers/authController.js';
import { protect }  from '../middleware/authMiddleware.js';

router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

export default router;