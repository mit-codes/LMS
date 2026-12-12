import mongoose  from 'mongoose';

const installmentSchema = new mongoose.Schema(
  {
    feeStructureId: { type: mongoose.Schema.Types.ObjectId, ref: "FeeStructure", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    installmentNumber: { type: Number, required: true },
    amount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ["Pending", "Paid", "Overdue", "Waived"], default: "Pending" },
    paidAt: { type: Date },
    paidAmount: { type: Number },
    isExtended: { type: Boolean, default: false },
    originalDueDate: { type: Date },
    extendedAt: { type: Date },
    extensionReason: { type: String, trim: true },
    extendedBy: { type: String },
  },
  { timestamps: true }
);

installmentSchema.index({ studentId: 1 });
installmentSchema.index({ status: 1 });
installmentSchema.index({ dueDate: 1 });
installmentSchema.index({ feeStructureId: 1 });
installmentSchema.index({ isExtended: 1 });
installmentSchema.index({ studentId: 1, status: 1, dueDate: 1 });

export default mongoose.model("Installment", installmentSchema);