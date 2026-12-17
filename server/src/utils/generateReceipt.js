import PDFDocument from 'pdfkit';

const black = '#292b27';
const yellow = '#f1d429';
const ink = '#192952';

function wordmark(doc) {
  doc.save().translate(64,62).lineCap('round').lineJoin('round').lineWidth(7);
  doc.path('M4 10 H28 M16 10 V41 M92 14 V31 Q92 46 108 40 M92 23 H105').stroke(yellow);
  doc.circle(37,26,11).stroke(black);
  doc.circle(69,26,11).stroke(black);
  doc.moveTo(58,26).lineTo(58,46).stroke(black);
  doc.path('M133 36 C112 44 111 15 124 15 Q136 15 136 26 H115 M146 5 V32 Q146 38 153 38').stroke(black);
  doc.fillColor(black).font('Helvetica-Bold').fontSize(6).text('SINCE 2013',98,3,{lineBreak:false});
  doc.fontSize(10).text('®',153,0,{lineBreak:false});
  doc.font('Helvetica').fontSize(13).text('Multimedia',83,44,{characterSpacing:0.6,lineBreak:false});
  doc.restore();
}

export default function generateReceiptPDF(p) {
  return new Promise((resolve,reject) => {
    const doc = new PDFDocument({size:[584,830],margin:0,info:{Title:'Toptel Multimedia | Fees receipt'}});
    const chunks = [];
    doc.on('data',chunk => chunks.push(chunk));
    doc.on('end',()=>resolve(Buffer.concat(chunks)));
    doc.on('error',reject);

    function label(value,x,y,width,size=13,color=black,align='left',font='Helvetica-Bold') {
      const str = String(value ?? '—').replace(/\s+/g,' ').trim();
      doc.font(font).fontSize(size).fillColor(color);
      while (size > 8 && doc.widthOfString(str) > width) doc.fontSize(--size);
      doc.text(str,x,y,{width,align,lineBreak:false,ellipsis:true,height:22});
    }
    const box = (x,y,w,h) => doc.rect(x,y,w,h).lineWidth(1.2).stroke(black);
    function field(value,x,y,w,h=30) {
      box(x,y,w,h);
      const str = String(value || '—').replace(/\s+/g,' ');
      doc.font('Helvetica-Oblique').fontSize(19).fillColor(ink);
      const scale = Math.min(1,(w-18)/doc.widthOfString(str));
      doc.save().translate(x+9,y+(h-19)/2+2).scale(scale,1);
      doc.text(str,0,0,{lineBreak:false});
      doc.restore();
    }
    doc.rect(39,31,506,761).lineWidth(8).stroke(yellow);
    label('AN ISO 9001:2015 CERTIFIED INSTITUTE',44,43,496,10,black,'center');
    wordmark(doc);
    label('RECEIPT NO:',427,68,100,10);
    field(p.receiptNo,427,82,98);
    doc.rect(31,128,522,43).fill(black);
    label('FEES RECEIPT',31,136,522,31,'white','center');
    label('DATE:',357,190,38,11);
    field(new Date(p.paymentDate).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata'}),397,178,128);
    const demo = p.receiptNo?.startsWith('DEMO-');
    if (demo) label('SAMPLE ONLY  /  NO FINANCIAL VALUE',62,189,280,11,'#994020');
    label('Fees Received from',62,236,460,15);
    field(p.studentName,62,255,462);
    const money = Number(p.amount).toLocaleString('en-IN',{maximumFractionDigits:2}) + '/-';
    label('The Sum of Rupees',62,298,144,15);
    label('For (Course Name)',213,298,310,15);
    field(money,62,318,134);
    field(p.courseName,213,318,311);
    label('Payment Received in',62,369,300,12);
    const mode = {Cheque:'CHECK','Bank Transfer':'BANK'}[p.paymentMode] || p.paymentMode.toUpperCase();
    const modes = ['CASH','CHECK','UPI','BANK'];
    if (!modes.includes(mode)) modes.push(mode);
    const step = 482/modes.length;
    modes.forEach((name,i)=>{
      const x = 62+i*step, w = step-20;
      box(x,386,w,46);
      doc.rect(x,386,w,23).fill(black);
      label(name,x,392,w,12,'white','center');
      const mid = x+w/2;
      if (name === mode) doc.path(`M${mid-12} 419 l6 7 l18 -13`).lineWidth(2).stroke(ink);
      else label('—',x,414,w,12,ink,'center');
    });
    const n = Number(p.installmentNumber);
    const suffix = n%100 >= 11 && n%100 <= 13 ? 'th' : ['th','st','nd','rd'][n%10] || 'th';
    [n ? n+suffix : '—',money,p.mobile].forEach((value,i)=>{
      const y = 474+i*38;
      doc.rect(93,y,115,29).fill(i===1?'#e1e2df':black);
      box(93,y,115,29);
      if (i===1) doc.save().translate(0,y).path('M145 6 H157 M145 11 H157 M145 6 C158 6 158 16 145 16 L154 24').lineWidth(1.6).stroke(black).restore();
      else label(i===0?'Installment No.':'Mobile No.',105,y+9,100,12,'white');
      field(value,208,y,285,29);
    });
    box(78,618,204,51);
    box(304,618,206,51);
    label('Student Signature',78,675,204,13,black,'center');
    label('Authorized Signature',304,675,206,13,black,'center');
    label('*FEES WILL BE NOT REFUNDABLE',44,698,496,11,black,'center');
    label('www.toptelmultimedia.in',44,719,496,15,black,'center');
    doc.rect(35,745,514,51).fill(yellow);
    doc.roundedRect(44,751,102,37,7).fill(black);
    label('OUR',52,756,86,13,yellow);
    label('BRANCHES',52,771,86,13,yellow);
    doc.rect(341,750,1,38).fill(black);
    for (const [x,branch,phone] of [[175,'Sarthana','+91 90990 09026'],[375,'Yogichowk','+91 99046 00063']]) {
      doc.circle(x,769,13).fill(black);
      doc.save().translate(x-7,762).path('M1 0 L5 0 L6 4 L4 6 L8 10 L10 8 L14 9 L14 13 Q5 15 0 3 Z').fill(yellow).restore();
      label(branch,x+18,754,138,13);
      label(phone,x+18,770,138,15);
    }
    doc.end();
  });
}
