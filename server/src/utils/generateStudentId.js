const Counter = require("../models/Counter");

async function generateStudentId() {
  const currentYear = new Date().getFullYear();
  const counter = await Counter.findByIdAndUpdate(
    "studentId",
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `TSA-${currentYear}-${String(counter.seq).padStart(3, "0")}`;
}

async function generateAdmissionNo() {
  const currentYear = new Date().getFullYear();
  const counter = await Counter.findByIdAndUpdate(
    "admissionNo",
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `ADM-${currentYear}-${String(counter.seq).padStart(3, "0")}`;
}

async function generateReceiptNo() {
  const currentYear = new Date().getFullYear();
  const counter = await Counter.findByIdAndUpdate(
    "receiptNo",
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `RCP-${currentYear}-${String(counter.seq).padStart(3, "0")}`;
}

module.exports = {
  generateStudentId,
  generateAdmissionNo,
  generateReceiptNo,
};