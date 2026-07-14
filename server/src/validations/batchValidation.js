import { z } from 'zod';

export const createBatchSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  courseId: z.string().length(24, "Course ID must be a valid MongoDB ObjectId"),
  facultyId: z.string().length(24, "Faculty ID must be a valid MongoDB ObjectId").optional(),
  startDate: z.string().min(1, "Start date is required"),
  timing: z.object({
    startTime: z.string(),
    endTime: z.string()
  }).optional(),
  days: z.array(z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])).min(1, "At least one day is required"),
  mode: z.enum(['Online', 'Offline', 'Hybrid'], { message: "Mode must be Online, Offline, or Hybrid" }),
  maxCapacity: z.number().positive("Max capacity must be positive").int("Max capacity must be an integer")
});

export const updateBatchSchema = createBatchSchema.partial();