import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import Student from '../src/models/Student.js';
import User from '../src/models/User.js';

/**
 * Backfill Student.photo (and the linked User.photo) from legacy
 * `docType: "Photo"` documents that were uploaded before the dedicated
 * profile-photo endpoint existed.
 *
 * Dry-run by default. Pass --apply to persist changes.
 *
 *   node scripts/backfillStudentPhotos.js
 *   node scripts/backfillStudentPhotos.js --apply
 */
const apply = process.argv.includes('--apply');

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${apply ? 'APPLY' : 'DRY RUN'})`);

  const students = await Student.find({ 'documents.docType': /^photo$/i });
  console.log(`Found ${students.length} student(s) with legacy Photo documents`);

  let updated = 0;
  let skipped = 0;

  for (const student of students) {
    const photoDoc = [...student.documents]
      .filter((doc) => /^photo$/i.test((doc.docType || '').trim()) && doc.url)
      .pop();

    if (!photoDoc) {
      skipped++;
      continue;
    }

    if (student.photo === photoDoc.url && student.photoPublicId === photoDoc.publicId) {
      skipped++;
      continue;
    }

    console.log(
      `Student ${student.studentId || student._id}: photo ${student.photo ? 'replaced' : 'set'} -> ${photoDoc.url}`
    );

    if (apply) {
      student.photo = photoDoc.url;
      student.photoPublicId = photoDoc.publicId || null;
      await student.save();

      if (student.userId) {
        await User.findByIdAndUpdate(student.userId, {
          photo: student.photo,
          photoPublicId: student.photoPublicId,
        });
      }
    }

    updated++;
  }

  console.log(`${apply ? 'Updated' : 'Would update'} ${updated} student(s), skipped ${skipped}`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
