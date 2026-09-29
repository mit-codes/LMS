import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import Batch from '../src/models/Batch.js';
import Student from '../src/models/Student.js';

async function syncBatchEnrolledCount() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const batches = await Batch.find({ status: { $ne: 'Cancelled' } });
  console.log(`Found ${batches.length} batches to sync`);

  let fixed = 0;
  for (const batch of batches) {
    const activeCount = await Student.countDocuments({ batchId: batch._id, status: 'Active' });
    if (batch.enrolledCount !== activeCount) {
      console.log(`Batch ${batch.name} (${batch._id}): enrolledCount=${batch.enrolledCount}, actual Active=${activeCount}`);
      await Batch.findByIdAndUpdate(batch._id, { enrolledCount: activeCount });
      fixed++;
    }
  }

  console.log(`Fixed ${fixed} batches`);
  await mongoose.disconnect();
  process.exit(0);
}

syncBatchEnrolledCount().catch(err => {
  console.error(err);
  process.exit(1);
});