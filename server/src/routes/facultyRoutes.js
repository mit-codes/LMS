import express from 'express';
const router = express.Router();
import {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  toggleFacultyStatus,
} from '../controllers/facultyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { allowOnly } from '../middleware/roleMiddleware.js';
import { uploadPhoto } from '../middleware/uploadMiddleware.js';

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllFaculty).post(uploadPhoto, createFaculty);
router.route("/:id").get(getFacultyById).put(uploadPhoto, updateFaculty).delete(deleteFaculty);
router.patch("/:id/status", toggleFacultyStatus);

export default router;
