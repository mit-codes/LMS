import mongoose  from 'mongoose';

const conceptSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  order: { type: Number, default: 0 },
  isCompleted: { type: Boolean, default: false },
});

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, trim: true },
    slug: { type: String, unique: true, lowercase: true },
    description: { type: String },
    duration: {
      value: { type: Number, required: true },
      unit: { type: String, enum: ["hours", "days", "months"], default: "months" },
    },
    totalFee: { type: Number, required: true },
    registrationFee: { type: Number, default: 0 },
    isCertificateEligible: { type: Boolean, default: true },
    status: { type: String, enum: ["Active", "Inactive", "Archived"], default: "Active" },
    concepts: [conceptSchema],
  },
  { timestamps: true }
);

courseSchema.pre("save", function (next) {
  if (!this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
  }
  next();
});

courseSchema.index({ status: 1 });


export default mongoose.model("Course", courseSchema);