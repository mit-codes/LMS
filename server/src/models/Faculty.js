import mongoose  from 'mongoose';

const facultySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    mobile: { type: String, required: true },
    photo: { type: String },
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
    skills: [{ type: String, trim: true }],
    qualifications: { type: String },
    joiningDate: { type: Date },
    documents: [{ docType: String, url: String }],
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

facultySchema.index({ status: 1 });
facultySchema.index({ mobile: 1 });

export default mongoose.model("Faculty", facultySchema);