import mongoose  from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    installmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Installment", required: true },
    feeStructureId: { type: mongoose.Schema.Types.ObjectId, ref: "FeeStructure", required: true },
    amount: { type: Number, required: true },
    paymentDate: { type: Date, required: true },
    paymentMode: { type: String, enum: ["Cash", "Card", "UPI", "Bank Transfer", "Cheque", "Online"], required: true },
    referenceNo: { type: String },
    receiptNo: { type: String, unique: true },
    receiptUrl: { type: String },
    notes: { type: String },
    recordedBy: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ studentId: 1 });

paymentSchema.index({ paymentDate: -1 });
paymentSchema.index({ createdAt: -1 });

export default mongoose.model("Payment", paymentSchema);