import { z }  from 'zod';

const leadCreateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  whatsapp: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number").optional(),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  education: z.string().optional(),
  city: z.string().optional(),
  courseInterested: z.string().optional(),
  source: z.enum(["Website", "Walk-In", "WhatsApp", "Facebook", "Instagram", "Google Ads", "Referral", "JustDial", "Other"]),
  assignedCounselor: z.string().optional(),
  notes: z.string().optional(),
});

const leadUpdateSchema = leadCreateSchema.partial();

const followUpSchema = z.object({
  date: z.string().datetime({ message: "Invalid date format" }).or(z.string().date({ message: "Invalid date format" })).or(z.date()),
  notes: z.string().min(5, "Notes must be at least 5 characters"),
  nextAction: z.string().optional(),
  conductedBy: z.string().optional(),
});

export {
  leadCreateSchema,
  leadUpdateSchema,
  followUpSchema,
};