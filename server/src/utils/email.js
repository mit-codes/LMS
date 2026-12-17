import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const hasSmtpConfig = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
);

if (!hasSmtpConfig && process.env.NODE_ENV === 'production') {
  throw new Error(
    'SMTP is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS before starting in production.'
  );
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

/**
 * Verify the SMTP transport once at startup. Best-effort: logs a clear error
 * but does not crash the process when the mail server is temporarily down.
 */
export const verifyEmailTransport = async () => {
  if (!hasSmtpConfig || process.env.NODE_ENV === 'test') return { verified: false, devMode: true };
  try {
    await transporter.verify();
    console.log('[EMAIL] SMTP transport verified');
    return { verified: true };
  } catch (error) {
    console.error('[EMAIL] SMTP transport verification failed:', error.message);
    return { verified: false, error: error.message };
  }
};

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

export function renderEmail({ title, content, actionUrl, actionText }) {
  const url = actionUrl && /^https?:\/\//i.test(actionUrl) ? escapeHtml(actionUrl) : '';
  const text = [title, content, url && actionText + ' — ' + actionUrl, 'Toptel Multimedia']
    .filter(Boolean).join('\n\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#faf7ed;color:#0d1c2e;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:6px solid #f1d429">
<tr><td align="center" style="padding:16px 0;font-size:10px;font-weight:bold">AN ISO 9001:2015 CERTIFIED INSTITUTE<br><br>
<img width="176" alt="Toptel Multimedia" src="cid:toptel-logo"></td></tr>
<tr><td align="center" bgcolor="#292b27" style="padding:16px;color:#fff;font-size:19px;letter-spacing:1px;font-weight:bold">ACCOUNT SECURITY</td></tr>
<tr><td style="padding:32px 7% 24px">
<h1 style="font-size:28px;line-height:34px;letter-spacing:-.7px;margin:12px 0 22px">${escapeHtml(title)}</h1>
<div style="color:#414753;font-size:16px;line-height:25px">${escapeHtml(content).replace(/\n/g,'<br>')}</div>
${url ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0"><tr>
<td bgcolor="#f1d429" style="border-radius:5px"><a href="${url}" style="display:inline-block;padding:16px 24px;color:#292b27;text-decoration:none;font-size:16px;font-weight:bold">${escapeHtml(actionText)} &nbsp; &#8594;</a></td>
</tr></table>
<div style="padding:16px;background:#faf7ed;border-radius:10px;color:#233144;font-size:14px;line-height:22px">
If you didn’t request this change, you can ignore this email. Your password will stay the same.</div>
<p style="margin:24px 0 6px;font-size:13px;color:#475c75">If the button doesn’t work, copy this link into your browser.</p>
<a style="display:block;font-size:13px;line-height:20px;color:#292b27;word-break:break-all;overflow-wrap:anywhere" href="${url}">${url}</a>` : ''}
</td></tr><tr><td align="center" bgcolor="#f1d429" style="padding:18px 8px;font-size:14px;line-height:22px">
<strong>Sarthana</strong> &nbsp; <a style="color:#292b27" href="tel:+919099009026">+91 90990 09026</a><br>
<strong>Yogichowk</strong> &nbsp; <a style="color:#292b27" href="tel:+919904600063">+91 99046 00063</a><br>
<strong>www.toptelmultimedia.in</strong></td></tr>
</table></td></tr></table></body></html>`;
  return { html, text };
}

export const sendEmail = async ({ to, subject, title, content, actionUrl, actionText }) => {
  const { html, text: textContent } = renderEmail({ title, content, actionUrl, actionText });

  const mailOptions = {
    from: `"${process.env.FROM_NAME || 'Toptel Multimedia'}" <${process.env.FROM_EMAIL || process.env.SMTP_USER}>`,
    to,
    subject,
    text: textContent,
    html,
    attachments: [{ filename: 'toptel.png', cid: 'toptel-logo', path: fileURLToPath(new URL('./toptel.png', import.meta.url)) }],
  };

  const hasSmtpConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (!hasSmtpConfig && process.env.NODE_ENV === 'production') {
    throw new Error(
      'Email delivery is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS.'
    );
  }

  if (!hasSmtpConfig || process.env.NODE_ENV === 'test') {
    console.log('\n╔══════════════════════════════════════════════════════════════════╗');
    console.log('║  [DEV MODE] Email would be sent (SMTP not configured or test)    ║');
    console.log('╠══════════════════════════════════════════════════════════════════╣');
    console.log(`║  To: ${to.padEnd(56)} ║`);
    console.log(`║  Subject: ${subject.padEnd(50)} ║`);
    console.log('║  ──────────────────────────────────────────────────────────────── ║');
    console.log(`║  ${title.padEnd(56)} ║`);
    console.log('║  ──────────────────────────────────────────────────────────────── ║');
    if (actionUrl) {
      console.log(`║  Action URL: ${actionUrl.padEnd(45)} ║`);
    }
    console.log('╚══════════════════════════════════════════════════════════════════╝\n');
    return { success: true, message: 'Email logged to console (dev/test mode)', devMode: true };
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId, devMode: false };
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

export const resetMessage = (resetUrl, userName) => ({
    subject: 'Password Reset Request - Toptel Multimedia',
    title: 'Reset your password',
    content: `Hello ${userName || 'there'},\n\nUse the link below to choose a new password for your Toptel account. The link expires in 15 minutes. Please keep it private.`,
    actionUrl: resetUrl,
    actionText: 'Choose a new password',
});

export const sendPasswordResetEmail = (to, resetUrl, userName) =>
  sendEmail({ to, ...resetMessage(resetUrl, userName) });
