import { z } from 'zod';

export const createFacultySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  email: z.string().email("Invalid email address"),
  mobile: z.string().min(10, "Mobile must be at least 10 digits").max(15, "Mobile must be at most 15 digits"),
  skills: z.array(z.string()).optional(),
  status: z.enum(['Active', 'Inactive']).optional()
});

export const updateFacultySchema = createFacultySchema.partial();