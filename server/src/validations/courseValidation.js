import { z } from 'zod';

export const createCourseSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  category: z.string().min(2, "Category must be at least 2 characters"),
  duration: z.object({
    value: z.number().positive("Duration value must be positive"),
    unit: z.enum(['hours', 'days', 'months'], { message: "Unit must be hours, days, or months" })
  }),
  totalFee: z.number().positive("Total fee must be positive"),
  registrationFee: z.number().min(0, "Registration fee cannot be negative").optional(),
  description: z.string().optional(),
  isCertificateEligible: z.boolean().optional()
});

export const updateCourseSchema = createCourseSchema.partial();