const { z } = require("zod");

const paymentSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
  installmentId: z.string().min(1, "Installment ID is required"),
  amount: z.number().positive("Amount must be positive"),
  paymentDate: z.string().min(1, "Payment date is required"),
  paymentMode: z.enum(["Cash", "UPI", "Bank Transfer", "Cheque", "Online"], {
    message: "Payment mode must be Cash, UPI, Bank Transfer, Cheque, or Online",
  }),
  referenceNo: z.string().optional(),
  notes: z.string().optional(),
});

module.exports = {
  paymentSchema,
};