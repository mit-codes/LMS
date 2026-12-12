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

const getHtmlTemplate = (title, content, actionUrl, actionText) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; background-color: #f4f4f4;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
    <tr>
      <td style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a8a 100%); padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600; letter-spacing: -0.5px;">Toptel Skill Academy</h1>
        <p style="margin: 12px 0 0; color: rgba(255,255,255,0.85); font-size: 14px;">Institute Management System</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 40px 30px;">
        <h2 style="margin: 0 0 20px; color: #1e3a5f; font-size: 22px; font-weight: 600;">${title}</h2>
        <div style="color: #444444; font-size: 16px; line-height: 1.6;">
          ${content}
        </div>
        ${actionUrl && actionText ? `
        <div style="text-align: center; margin: 36px 0;">
          <a href="${actionUrl}" style="display: inline-block; background: linear-gradient(135deg, #1e3a5f 0%, #2d5a8a 100%); color: #ffffff; text-decoration: none; padding: 16px 36px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 14px rgba(30, 58, 95, 0.3);">
            ${actionText}
          </a>
        </div>
        ` : ''}
        <hr style="border: none; border-top: 1px solid #e8e8e8; margin: 32px 0;">
        <p style="margin: 0; color: #888888; font-size: 13px; line-height: 1.5;">
          If you didn't request this, please ignore this email or contact support if you have concerns.<br>
          This link will expire in 15 minutes for security reasons.
        </p>
      </td>
    </tr>
    <tr>
      <td style="background-color: #f8f9fa; padding: 24px 30px; text-align: center; border-top: 1px solid #e8e8e8;">
        <p style="margin: 0; color: #888888; font-size: 12px;">
          © ${new Date().getFullYear()} Toptel Skill Academy. All rights reserved.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

export const sendEmail = async ({ to, subject, title, content, actionUrl, actionText }) => {
  const html = getHtmlTemplate(title, content, actionUrl, actionText);
  const textContent = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

  const mailOptions = {
    from: `"${process.env.FROM_NAME || 'Toptel Skill Academy'}" <${process.env.FROM_EMAIL || process.env.SMTP_USER}>`,
    to,
    subject,
    text: textContent,
    html,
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

export const sendPasswordResetEmail = async (email, resetUrl, userName) => {
  return sendEmail({
    to: email,
    subject: 'Password Reset Request - Toptel Skill Academy',
    title: 'Reset Your Password',
    content: `Hello ${userName || 'there'},<br><br>We received a request to reset your password. Click the button below to create a new password:<br><br>If the button doesn't work, copy and paste this link into your browser:<br><code style="background: #f4f4f4; padding: 8px 12px; border-radius: 4px; font-size: 13px; color: #666; display: block; margin: 12px 0; word-break: break-all;">${resetUrl}</code>`,
    actionUrl: resetUrl,
    actionText: 'Reset Password',
  });
};