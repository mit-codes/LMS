import mongoose  from 'mongoose';

const attendanceRecordSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  status: { type: String, enum: ["Present", "Absent", "Late"], required: true },
  topic: { type: String, trim: true },
  conceptId: { type: String },
});

const attendanceSchema = new mongoose.Schema(
  {
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
    date: { type: Date, required: true },
    markedBy: { type: String },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" },
    topic: { type: String, trim: true },
    conceptId: { type: String },
    records: [attendanceRecordSchema],
  },
  { timestamps: true }
);

attendanceSchema.index({ batchId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: -1 });

export default mongoose.model("Attendance", attendanceSchema);