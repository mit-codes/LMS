import express  from 'express';
const router = express.Router();
import {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
  updateBatchProgress,
}  from '../controllers/batchController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllBatches).post(createBatch);
router.route("/:id").get(getBatchById).put(updateBatch).delete(deleteBatch);
router.patch("/:id/progress", updateBatchProgress);

export default router;