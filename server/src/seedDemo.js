import 'dotenv/config';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import User from './models/User.js';
import Student from './models/Student.js';
import Faculty from './models/Faculty.js';
import Course from './models/Course.js';
import Batch from './models/Batch.js';
import Lead from './models/Lead.js';
import Expense from './models/Expense.js';
import Attendance from './models/Attendance.js';
import FeeStructure from './models/FeeStructure.js';
import Payment from './models/Payment.js';
import Installment from './models/Installment.js';
import Notification from './models/Notification.js';

const programs = [
  ['Full Stack Development', 'Riya Shah', 36000, ['JavaScript', 'React', 'Express', 'MongoDB']],
  ['Data Analytics', 'Dev Joshi', 27000, ['Excel', 'SQL', 'Python', 'Power BI']],
  ['Product Design', 'Nisha Rao', 24000, ['Research', 'Wireframes', 'Prototypes', 'Testing']],
];
const first = 'Aarav Diya Kabir Meera Rohan Nidhi Ishaan Anya Vihaan Tara Jay Zoya'.split(' ');
const last = ['Patel', 'Mehta', 'Desai', 'Kapoor', 'Dave'];
const password = () => randomBytes(18).toString('base64url') + 'Aa1!';
const days = ['Monday', 'Wednesday', 'Friday'];

export async function seedDemo(expectedDb, adminEmail = 'admin@example.test') {
  if (!expectedDb || mongoose.connection.name !== expectedDb || ['admin','local','config'].includes(expectedDb)) {
    throw new Error('Database name mismatch. Pass the exact LMS database name.');
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail)) throw new Error('Invalid admin email');
  const models = [User, Student, Faculty, Course, Batch, Lead, Expense, Attendance,
    FeeStructure, Payment, Installment, Notification];
  await Promise.all(models.map(model => model.init()));
  const now = new Date();
  const ago = n => new Date(now.getTime() - n * 86400000);
  const credentials = {
    adminEmail, adminPassword: password(),
    students: programs.map(([course], index) => ({
      course, email: 'student' + (12 * index + 1) + '@example.test', password: password(),
    })),
  };

  await mongoose.connection.transaction(async session => {
    for (const model of models) {
      if (await model.exists({}).session(session)) throw new Error('Seed cancelled. LMS already contains records.');
    }
    const save = (Model, data, date) => new Model({ ...data, createdAt: date, updatedAt: date })
      .save({ session, timestamps: false });
    const admin = await save(User, { name: 'Demo Administrator', role: 'admin',
      email: adminEmail, password: credentials.adminPassword }, ago(36));

    for (const [p, [name, teacher, totalFee, skills]] of programs.entries()) {
      const course = await save(Course, { name, totalFee, category: 'Technology',
        duration: { value: 3, unit: 'months' }, concepts: skills.map((name, order) => ({ name, order })) }, ago(35));
      const courseId = course._id;
      const faculty = await save(Faculty, { name: teacher, courses: [courseId], skills,
        joiningDate: ago(34), mobile: '000000010' + p }, ago(34));
      const facultyId = faculty._id;
      const batch = await save(Batch, { name: name + ' / A', courseId, facultyId, facultyIds: [facultyId],
        days, startDate: ago(24), endDate: ago(-66), status: 'Active', enrolledCount: 12,
        timing: { startTime: '10:00', endTime: '12:00' }, maxCapacity: 18 }, ago(33));
      const batchId = batch._id;
      const students = [];
      for (let j = 0; j < 20; j++) {
        const i = p * 20 + j;
        const person = { name: first[i % 12] + ' ' + last[Math.floor(i / 12)],
          mobile: String(i + 1).padStart(10, '0'), city: ['Surat','Ahmedabad','Vadodara'][i % 3] };
        const source = ['Website','Instagram','Walk-In','Referral'][i % 4];
        const lead = { ...person, source, courseInterested: courseId, notes: 'Demo enquiry' };
        if (j >= 12) {
          const status = ['New','Contacted','Interested','Demo Scheduled','Follow-up Pending','Not Interested','New','Interested'][j-12];
          await save(Lead, { ...lead, status, email: 'lead' + i + '@example.test',
            demo: status === 'Demo Scheduled' ? { scheduledDate: ago(-1), scheduledTime: '14:00', mode: 'Online' } : undefined,
            followUps: status === 'Follow-up Pending' ? [{ date: ago(1), notes: 'Asked about weekend timings', nextAction: 'Call tomorrow' }] : []
          }, ago(20-j));
          continue;
        }
        const enrollmentDate = ago(31 - j % 7);
        const email = 'student' + (students.length + 1 + 12*p) + '@example.test';
        const studentId = new mongoose.Types.ObjectId();
        const user = await save(User, { name: person.name, email, role: 'student', studentRef: studentId,
          password: j === 0 ? credentials.students[p].password : password() }, enrollmentDate);
        const code = String(i+1).padStart(3,'0');
        await save(Student, { ...person, _id: studentId, studentId: 'DEMO-' + code,
          admissionNumber: 'ADM-DEMO-' + code, userId: user._id, courseId, batchId, email, enrollmentDate }, enrollmentDate);
        students.push(studentId);
        await save(Lead, { ...lead, email, status: 'Converted', isConverted: true,
          convertedAt: enrollmentDate, convertedStudentId: studentId }, ago(32));
        const amount = totalFee / 3;
        const paid = [2,1,2,3][j%4];
        const fee = await save(FeeStructure, { studentId, courseId, totalFee, netPayable: totalFee,
          totalInstallments: 3, amountPaid: amount * paid }, enrollmentDate);
        for (let k = 0; k < 3; k++) {
          const dueDate = [enrollmentDate, ago(8), ago(-18)][k];
          const paidAt = k < paid ? [enrollmentDate, ago(8-j%6), ago(1)][k] : undefined;
          const fields = { studentId, feeStructureId: fee._id, amount };
          const installment = await save(Installment, { ...fields, installmentNumber: k+1, dueDate,
            status: paidAt ? 'Paid' : dueDate < now ? 'Overdue' : 'Pending',
            paidAt, paidAmount: paidAt ? amount : 0 }, enrollmentDate);
          if (paidAt) await save(Payment, { ...fields, installmentId: installment._id, paymentDate: paidAt,
            paymentMode: ['UPI','Card','Cash'][(j+k)%3], receiptNo: 'DEMO-' + code + '-' + (k+1),
            recordedBy: admin.name, notes: 'Sample payment' }, paidAt);
        }
        await save(Notification, { userId: user._id, type: 'fee', title: 'Fee statement available',
          message: 'Review your payments and remaining installments.', link: '/student/fees' }, ago(1));
      }
      for (let d = 24; d >= 1; d--) {
        const date = ago(d);
        date.setUTCHours(0,0,0,0);
        if (![1,3,5].includes(date.getUTCDay())) continue;
        await save(Attendance, { date, batchId, facultyId, markedBy: teacher, topic: skills[Math.floor((24-d)/7)],
          records: students.map((studentId, index) => ({ studentId,
            status: (index+d)%9 === 0 ? 'Absent' : (index+d)%11 === 0 ? 'Late' : 'Present' })) }, date);
      }
    }
    for (const [title, amount, d] of [['Rent',18000,29],['Internet',1400,21],['Printing',850,13],['Marketing',4200,4]]) {
      await save(Expense, { title, category: title, categoryType: d > 15 ? 'Fixed' : 'Other',
        amount, expenseDate: ago(d), recordedBy: admin.name }, ago(d));
    }
    await save(Notification, { userId: admin._id, type: 'demo', title: 'Upcoming demos',
      message: 'Three prospective students are booked for tomorrow.', link: '/admin/leads' }, now);
  });
  return credentials;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , db, email] = process.argv;
    if (!process.stdout.isTTY || !db) throw new Error('Run interactively with the target database name.');
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    const login = await seedDemo(db, email);
    console.log('Demo created. Save these credentials privately.');
    console.log('Admin', login.adminEmail, login.adminPassword);
    for (const student of login.students) console.log(student.course, student.email, student.password);
  } catch (error) {
    console.error(error.message.replace(/mongodb(\+srv)?:\/\/\S+/gi, '[URI hidden]'));
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
