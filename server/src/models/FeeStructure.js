import mongoose  from 'mongoose';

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
    amountPending: { type: Number, default: 0 },
    totalInstallments: { type: Number, default: 1 },
  },
  { timestamps: true }
);

feeStructureSchema.pre("save", function (next) {
  this.amountPending = this.netPayable - this.amountPaid - (this.discount || 0);
  next();
});

feeStructureSchema.index({ studentId: 1 }, { unique: true });

export default mongoose.model("FeeStructure", feeStructureSchema);