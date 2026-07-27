import mongoose  from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" },
    facultyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Faculty" }],
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    timing: {
      startTime: String,
      endTime: String,
    },
    days: [{ type: String, enum: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"] }],
    mode: { type: String, enum: ["Online", "In-Person", "Hybrid"], default: "Online" },
    maxCapacity: { type: Number, required: true },
    enrolledCount: { type: Number, default: 0 },
    status: { type: String, enum: ["Upcoming", "Active", "Completed", "Cancelled"], default: "Upcoming" },
    coveredConceptIds: [{ type: String }],
  },
  { timestamps: true }
);

batchSchema.index({ courseId: 1 });
batchSchema.index({ status: 1 });
batchSchema.index({ facultyIds: 1 });

batchSchema.virtual("availableSeats").get(function () {
  return this.maxCapacity - this.enrolledCount;
});

batchSchema.set("toJSON", { virtuals: true });
batchSchema.set("toObject", { virtuals: true });

export default mongoose.model("Batch", batchSchema);