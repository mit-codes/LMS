import Counter  from '../models/Counter.js';

const getOrCreateCounter = async (name, currentYear) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { 
      $inc: { seq: 1 },
      $setOnInsert: { year: currentYear }
    },
    { upsert: true, new: true }
  );
  return counter;
};

const generateStudentId = async () => {
  const currentYear = new Date().getFullYear();
  const counter = await getOrCreateCounter("studentId", currentYear);
  return `TSA-${currentYear}-${String(counter.seq).padStart(3, "0")}`;
};

const generateAdmissionNo = async () => {
  const currentYear = new Date().getFullYear();
  const counter = await getOrCreateCounter("admissionNo", currentYear);
  return `ADM-${currentYear}-${String(counter.seq).padStart(3, "0")}`;
};

const generateReceiptNo = async () => {
  const currentYear = new Date().getFullYear();
  const counter = await getOrCreateCounter("receiptNo", currentYear);
  return `RCP-${currentYear}-${String(counter.seq).padStart(3, "0")}`;
};

export {
  generateStudentId,
  generateAdmissionNo,
  generateReceiptNo,
};