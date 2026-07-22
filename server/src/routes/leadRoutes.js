import express from 'express';
const router = express.Router();
import {
  getAllLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
  addFollowUp,
  schedulDemo,
  markDemoAttended,
  convertLead,
  exportLeads,
  importLeads,
} from '../controllers/leadController.js';
import { protect } from '../middleware/authMiddleware.js';
import { allowOnly } from '../middleware/roleMiddleware.js';
import { uploadCsv, uploadExcel } from '../middleware/uploadMiddleware.js';

import {
  leadCreateSchema,
  leadUpdateSchema,
  followUpSchema,
} from '../validations/leadValidation.js';
import validate from '../middleware/validationMiddleware.js';

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllLeads).post(validate(leadCreateSchema), createLead);
router.get("/export", exportLeads);
router.post("/import", uploadCsv, importLeads);
router.post("/import-excel", uploadExcel, importLeads);
router
  .route("/:id")
  .get(getLeadById)
  .put(validate(leadUpdateSchema), updateLead)
  .delete(deleteLead);
router.post("/:id/followup", validate(followUpSchema), addFollowUp);
router.post("/:id/demo", schedulDemo);
router.patch("/:id/demo/attended", markDemoAttended);
router.post("/:id/convert", convertLead);

export default router;