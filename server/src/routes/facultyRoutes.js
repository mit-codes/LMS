const express = require("express");
const router = express.Router();
const {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  toggleFacultyStatus,
} = require("../controllers/facultyController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");
const { uploadPhoto } = require("../middleware/uploadMiddleware");

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllFaculty).post(uploadPhoto, createFaculty);
router.route("/:id").get(getFacultyById).put(uploadPhoto, updateFaculty);
router.patch("/:id/status", toggleFacultyStatus);

module.exports = router;