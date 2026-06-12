const mongoose = require("mongoose");

const feeStructureSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, unique: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    totalFee: { type: Number, required: true },
    registrationFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    discountReason: { type: String },
    scholarship: { type: Number, default: 0 },
    netPayable: { type: Number, required: true },
    amountPaid: { type: Number, default: 0 },
    amountPending: { type: Number },
    totalInstallments: { type: Number, default: 1 },
  },
  { timestamps: true }
);

feeStructureSchema.pre("save", function (next) {
  this.amountPending = this.netPayable - this.amountPaid;
  next();
});

feeStructureSchema.index({ studentId: 1 }, { unique: true });

module.exports = mongoose.model("FeeStructure", feeStructureSchema);