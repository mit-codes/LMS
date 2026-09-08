import { z }  from 'zod';

const paymentSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
  installmentId: z.string().min(1, "Installment ID is required"),
  amount: z.number().positive("Amount must be positive"),
  paymentDate: z.string().min(1, "Payment date is required"),
  paymentMode: z.enum(["Cash", "Card", "UPI", "Bank Transfer", "Cheque", "Online"], {
    message: "Payment mode must be Cash, Card, UPI, Bank Transfer, Cheque, or Online",
  }),
  referenceNo: z.string().optional(),
  notes: z.string().optional(),
});

const extendDueDateSchema = z.object({
  newDueDate: z.string().min(1, "New due date is required"),
  reason: z.string().optional(),
});

export {
  paymentSchema,
  extendDueDateSchema,
};