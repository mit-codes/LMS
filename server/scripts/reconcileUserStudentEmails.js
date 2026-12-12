import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import Student from '../src/models/Student.js';
import User from '../src/models/User.js';

/**
 * Reconcile drift between Student.email (the address admins edit) and
 * User.email (the login/reset identity).
 *
 * - If User.email is an internal placeholder (…@toptel.com) and Student.email
 *   is a real address, the User email is updated.
 * - If both are real but different, the conflict is reported and NOT changed.
 *
 * Dry-run by default. Pass --apply to persist safe changes.
 *
 *   node scripts/reconcileUserStudentEmails.js
 *   node scripts/reconcileUserStudentEmails.js --apply
 */
const apply = process.argv.includes('--apply');
const PLACEHOLDER = /@toptel\.com$/i;

const isPlaceholder = (email) => typeof email === 'string' && PLACEHOLDER.test(email.trim());

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${apply ? 'APPLY' : 'DRY RUN'})`);

  const students = await Student.find({ email: { $exists: true, $nin: [null, ''] } });
  console.log(`Checking ${students.length} student(s) with an email`);

  let fixed = 0;
  let conflicts = 0;
  let skipped = 0;

  for (const student of students) {
    if (!student.userId) {
      skipped++;
      continue;
    }

    const user = await User.findById(student.userId);
    if (!user) {
      skipped++;
      continue;
    }

    const studentEmail = (student.email || '').trim().toLowerCase();
    const userEmail = (user.email || '').trim().toLowerCase();

    if (!studentEmail || isPlaceholder(studentEmail) || studentEmail === userEmail) {
      skipped++;
      continue;
    }

    if (!isPlaceholder(userEmail)) {
      console.log(
        `CONFLICT ${student.studentId || student._id}: Student.email=${studentEmail} but User.email=${userEmail}`
      );
      conflicts++;
      continue;
    }

    const taken = await User.findOne({ email: studentEmail, _id: { $ne: user._id } });
    if (taken) {
      console.log(
        `CONFLICT ${student.studentId || student._id}: ${studentEmail} is already used by User ${taken._id}`
      );
      conflicts++;
      continue;
    }

    console.log(
      `Student ${student.studentId || student._id}: User.email ${userEmail} -> ${studentEmail}`
    );

    if (apply) {
      user.email = studentEmail;
      await user.save();
    }

    fixed++;
  }

  console.log(
    `${apply ? 'Updated' : 'Would update'} ${fixed} account(s), ${conflicts} conflict(s), ${skipped} skipped`
  );

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
