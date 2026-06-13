import Counter  from '../models/Counter.js';

const getOrCreateCounter = async (name, currentYear) => {
  let counter = await Counter.findById(name);
  if (!counter) {
    counter = await Counter.create({ _id: name, seq: 1, year: currentYear });
    return counter;
  }
  if (counter.year !== currentYear) {
    counter.seq = 1;
    counter.year = currentYear;
    await counter.save();
    return counter;
  }
  counter.seq += 1;
  await counter.save();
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