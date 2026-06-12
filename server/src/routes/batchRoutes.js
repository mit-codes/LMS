const express = require("express");
const router = express.Router();
const {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
} = require("../controllers/batchController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllBatches).post(createBatch);
router.route("/:id").get(getBatchById).put(updateBatch).delete(deleteBatch);

module.exports = router;