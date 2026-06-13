import express  from 'express';
const router = express.Router();
import {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
}  from '../controllers/courseController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllCourses).post(createCourse);
router.route("/:id").get(getCourseById).put(updateCourse).delete(deleteCourse);

export default router;