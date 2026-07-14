import cron  from 'node-cron';
import Installment  from '../models/Installment.js';
import Student  from '../models/Student.js';
import { notifyStudent, notifyAdmins } from '../utils/createNotification.js';

const markOverdueInstallments = () => {
  cron.schedule("0 0 * * *", async () => {
    try {
      const overdueInstallments = await Installment.find(
        { dueDate: { $lt: new Date() }, status: "Pending" }
      ).populate({ path: 'studentId', select: 'name userId' });

      const modifiedIds = overdueInstallments.map(i => i._id);

      if (modifiedIds.length > 0) {
        await Installment.updateMany(
          { _id: { $in: modifiedIds } },
          { $set: { status: "Overdue" } }
        );

        for (const inst of overdueInstallments) {
          const student = inst.studentId;
          if (student?.userId) {
            notifyStudent(student.userId, {
              title: 'Installment Overdue',
              message: `Installment #${inst.installmentNumber} of ₹${inst.amount} is now overdue — due was ${inst.dueDate.toLocaleDateString('en-IN')}`,
              type: 'fee',
              link: '/student/fees',
            }).catch((err) => console.error('[NOTIFICATION ERROR] Overdue installment notification failed:', err.message));
          }
        }

        notifyAdmins({
          title: 'Installments Marked Overdue',
          message: `${modifiedIds.length} installment(s) marked as overdue`,
          type: 'fee',
          link: '/admin/fees',
        }).catch((err) => console.error('[NOTIFICATION ERROR] Overdue admin notification failed:', err.message));
      }

      console.log(`[CRON] Marked ${modifiedIds.length} overdue installments at ${new Date().toISOString()}`);
    } catch (error) {
      console.error(`[CRON] Error marking overdue installments: ${error.message}`);
    }
  });
};

export default markOverdueInstallments;