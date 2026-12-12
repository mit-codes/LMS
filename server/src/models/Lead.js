import mongoose  from 'mongoose';

const followUpSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  notes: { type: String, required: true },
  nextAction: { type: String },
  conductedBy: { type: String },
  createdAt: { type: Date, default: Date.now },
});

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    whatsapp: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    education: { type: String },
    city: { type: String },
    courseInterested: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
    source: {
      type: String,
      required: true,
      enum: ["Website","Walk-In","WhatsApp","Facebook","Instagram","Google Ads","Referral","JustDial","Other"],
    },
    status: {
      type: String,
      enum: ["New","Contacted","Follow-up Pending","Demo Scheduled","Demo Attended","Interested","Not Interested","Converted","Deleted"],
      default: "New",
    },
    assignedCounselor: { type: String },
    notes: { type: String },
    demo: {
      scheduledDate: Date,
      scheduledTime: String,
      mode: { type: String, enum: ["Online", "In-Person"] },
      attended: { type: Boolean, default: false },
    },
    followUps: [followUpSchema],
    isConverted: { type: Boolean, default: false },
    convertedAt: { type: Date },
    convertedStudentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
  },
  { timestamps: true }
);

leadSchema.index({ mobile: 1 });
leadSchema.index({ status: 1 });
leadSchema.index({ source: 1 });
leadSchema.index({ isConverted: 1 });
leadSchema.index({ status: 1, source: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });

export default mongoose.model("Lead", leadSchema);