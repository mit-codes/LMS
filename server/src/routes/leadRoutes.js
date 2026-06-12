const express = require("express");
const router = express.Router();
const {
  getAllLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
  addFollowUp,
  schedulDemo,
  markDemoAttended,
  convertLead,
} = require("../controllers/leadController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");

const {
  leadCreateSchema,
  leadUpdateSchema,
  followUpSchema,
} = require("../validations/leadValidation");
const validate = require("../middleware/validationMiddleware");

router.use(protect, allowOnly("admin"));

router.route("/").get(getAllLeads).post(validate(leadCreateSchema), createLead);
router
  .route("/:id")
  .get(getLeadById)
  .put(validate(leadUpdateSchema), updateLead)
  .delete(deleteLead);
router.post("/:id/followup", validate(followUpSchema), addFollowUp);
router.post("/:id/demo", schedulDemo);
router.patch("/:id/demo/attended", markDemoAttended);
router.post("/:id/convert", convertLead);

module.exports = router;