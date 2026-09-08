import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
    },
    categoryType: {
      type: String,
      enum: ['Fixed', 'Other'],
      required: [true, 'Expense category type is required'],
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Expense category is required'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount must be a positive number'],
    },
    expenseDate: {
      type: Date,
      required: [true, 'Expense date is required'],
      default: Date.now,
      index: true,
    },
    paymentMode: {
      type: String,
      enum: ['UPI', 'Cash', 'Card', 'Cheque'],
      default: 'UPI',
    },
    referenceNo: {
      type: String,
      trim: true,
      default: '',
    },
    vendorName: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    receiptUrl: {
      type: String,
      trim: true,
      default: '',
    },
    recordedBy: {
      type: String,
      trim: true,
      default: 'Admin',
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ expenseDate: -1, categoryType: 1 });
expenseSchema.index({ category: 1 });

export default mongoose.model('Expense', expenseSchema);
