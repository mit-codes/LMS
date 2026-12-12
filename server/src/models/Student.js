import mongoose  from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    studentId: { type: String, unique: true, sparse: true },
    admissionNumber: { type: String, unique: true, sparse: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    leadId: { type: mongoose.Schema.Types.ObjectId, ref: "Lead" },
    name: { type: String, required: true, trim: true },
    dob: { type: Date },
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    photo: { type: String },
    photoPublicId: { type: String },
    mobile: { type: String, required: true },
    whatsapp: { type: String },
    email: { type: String, lowercase: true, unique: true, sparse: true },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
    },
    qualification: { type: String },
    institution: { type: String },
    passingYear: { type: Number },
    parent: {
      name: String,
      mobile: String,
      relation: String,
    },
    emergencyContact: {
      name: String,
      mobile: String,
    },
    documents: [
      {
        docType: String,
        originalName: String,
        publicId: String,
        url: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
    enrollmentDate: { type: Date, default: Date.now },
    completionDate: { type: Date },
    status: { type: String, enum: ["Active", "On Hold", "Completed", "Dropped"], default: "Active" },
  },
  { timestamps: true }
);


studentSchema.index({ mobile: 1 });
studentSchema.index({ status: 1 });
studentSchema.index({ courseId: 1 });
studentSchema.index({ batchId: 1 });
studentSchema.index({ courseId: 1, batchId: 1, status: 1 });
studentSchema.index({ createdAt: -1 });

export default mongoose.model("Student", studentSchema);