const cron = require("node-cron");
const Installment = require("../models/Installment");

const markOverdueInstallments = () => {
  cron.schedule("0 0 * * *", async () => {
    try {
      const result = await Installment.updateMany(
        { dueDate: { $lt: new Date() }, status: "Pending" },
        { $set: { status: "Overdue" } }
      );
      console.log(`[CRON] Marked ${result.modifiedCount} overdue installments at ${new Date().toISOString()}`);
    } catch (error) {
      console.error(`[CRON] Error marking overdue installments: ${error.message}`);
    }
  });
};

module.exports = markOverdueInstallments;