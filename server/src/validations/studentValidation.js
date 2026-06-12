const { z } = require("zod");

const conversionSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  whatsapp: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number").optional(),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  dob: z.string().optional(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  address: z
    .object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pincode: z.string().optional(),
    })
    .optional(),
  qualification: z.string().optional(),
  institution: z.string().optional(),
  passingYear: z.number().min(1990, "Passing year must be 1990 or later").max(new Date().getFullYear(), "Passing year cannot be in the future").optional(),
  parent: z
    .object({
      name: z.string().optional(),
      mobile: z.string().optional(),
      relation: z.string().optional(),
    })
    .optional(),
  emergencyContact: z
    .object({
      name: z.string().optional(),
      mobile: z.string().optional(),
    })
    .optional(),
  courseId: z.string().min(1, "Course is required"),
  batchId: z.string().min(1, "Batch is required"),
  totalFee: z.number().positive("Total fee must be positive"),
  registrationFee: z.number().min(0, "Registration fee cannot be negative").optional(),
  discount: z.number().min(0, "Discount cannot be negative").optional(),
  discountReason: z.string().optional(),
  scholarship: z.number().min(0, "Scholarship cannot be negative").optional(),
  netPayable: z.number().positive("Net payable must be positive"),
  installmentPlan: z
    .array(
      z.object({
        installmentNumber: z.number().positive("Installment number must be positive"),
        amount: z.number().positive("Installment amount must be positive"),
        dueDate: z.string(),
      })
    )
    .min(1, "At least one installment is required"),
});

module.exports = {
  conversionSchema,
};