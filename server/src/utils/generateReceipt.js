const PDFDocument = require("pdfkit");

async function generateReceiptPDF(paymentData) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(24).font("Helvetica-Bold").text("TOPTEL SKILL ACADEMY", { align: "center" });
    doc.moveDown(0.5);
    doc.fontSize(16).font("Helvetica").text("Official Fee Receipt", { align: "center" });
    doc.moveDown(1);

    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    const leftCol = 70;
    const rightCol = 320;
    const labelWidth = 150;
    const valueWidth = 180;

    doc.fontSize(11).font("Helvetica-Bold");
    doc.text("Receipt No:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.receiptNo, rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Date:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(new Date(paymentData.paymentDate).toLocaleDateString(), rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Student Name:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.studentName, rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Student ID:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.studentId, rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Course:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.courseName, rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Installment No:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.installmentNumber?.toString() || "-", rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Payment Mode:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.paymentMode, rightCol, doc.y, { width: valueWidth });

    doc.moveDown(0.5);
    doc.font("Helvetica-Bold");
    doc.text("Reference No:", leftCol, doc.y, { width: labelWidth });
    doc.font("Helvetica");
    doc.text(paymentData.referenceNo || "-", rightCol, doc.y, { width: valueWidth });

    doc.moveDown(1.5);
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    const amountY = doc.y;
    doc.rect(70, amountY, 410, 60).stroke("#2d862d");
    doc.fontSize(18).font("Helvetica-Bold").fillColor("#2d862d");
    doc.text(`Amount Paid: Rs. ${paymentData.amount.toLocaleString("en-IN")}`, 90, amountY + 15, { width: 370, align: "center" });
    doc.fillColor("black");

    doc.moveDown(4);
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    doc.fontSize(10).font("Helvetica-Oblique").text("This is a computer-generated receipt and does not require a signature.", { align: "center" });
    doc.moveDown(2);

    doc.fontSize(11).font("Helvetica").text("Authorized Signatory", 380, doc.y, { width: 150, align: "right" });

    doc.end();
  });
}

module.exports = generateReceiptPDF;