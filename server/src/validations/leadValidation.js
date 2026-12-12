import { z }  from 'zod';

const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Follow-up Pending",
  "Demo Scheduled",
  "Demo Attended",
  "Interested",
  "Not Interested",
  "Converted",
  "Deleted",
];

const phoneField = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number");

const optionalPhoneField = phoneField.optional().or(z.literal(""));

const leadCreateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  mobile: phoneField,
  whatsapp: optionalPhoneField,
  email: z.string().trim().email("Invalid email address").optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  education: z.string().trim().optional(),
  city: z.string().trim().optional(),
  courseInterested: z.string().optional().or(z.literal("")),
  source: z.enum(["Website", "Walk-In", "WhatsApp", "Facebook", "Instagram", "Google Ads", "Referral", "JustDial", "Other"]),
  assignedCounselor: z.string().trim().optional(),
  notes: z.string().optional(),
});

const leadUpdateSchema = leadCreateSchema.partial().extend({
  status: z.enum(LEAD_STATUSES).optional(),
});

const followUpSchema = z.object({
  date: z.union(
    [z.string().datetime(), z.string().date(), z.date()],
    { error: "Invalid date format" }
  ),
  notes: z.string().min(5, "Notes must be at least 5 characters"),
  nextAction: z.string().optional(),
  conductedBy: z.string().optional(),
});

export {
  LEAD_STATUSES,
  leadCreateSchema,
  leadUpdateSchema,
  followUpSchema,
};
