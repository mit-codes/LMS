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
  },
  { timestamps: true }
);

installmentSchema.index({ studentId: 1 });
installmentSchema.index({ status: 1 });
installmentSchema.index({ dueDate: 1 });
installmentSchema.index({ feeStructureId: 1 });

export default mongoose.model("Installment", installmentSchema);