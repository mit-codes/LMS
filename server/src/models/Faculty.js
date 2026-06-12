const mongoose = require("mongoose");

const facultySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    mobile: { type: String, required: true },
    photo: { type: String },
    specialization: [{ type: String }],
    qualifications: { type: String },
    joiningDate: { type: Date },
    documents: [{ docType: String, url: String }],
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

facultySchema.index({ status: 1 });
facultySchema.index({ mobile: 1 });

module.exports = mongoose.model("Faculty", facultySchema);