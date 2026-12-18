const nodemailer = require('nodemailer');

const normalizeSmtpPassword = (rawPass) => String(rawPass || '').replace(/\s+/g, '').trim();

const escapeHtml = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isSmtpConfigured = () => Boolean(
    String(process.env.SMTP_USER || '').trim() &&
    normalizeSmtpPassword(process.env.SMTP_PASS)
);

const buildPasswordResetEmailHtml = ({ name, resetUrl }) => {
    const safeName = escapeHtml(name || 'LandGuard Member');
    const safeUrl = escapeHtml(resetUrl || '');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your LandGuard Password</title>
</head>
<body style="margin:0;padding:0;background-color:#f8f7f5;font-family:'Segoe UI',Arial,sans-serif;color:#181610;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8f7f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e7e3da;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#002147;padding:28px 32px;border-bottom:4px solid #f0a800;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#f0a800;">
                Kenya Digital Land Registry
              </p>
              <h1 style="margin:8px 0 0;font-size:24px;font-weight:800;color:#ffffff;">
                Land<span style="color:#f0a800;">Guard</span> Password Reset
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#002147;">
                Hello <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#574f3d;">
                We received a request to reset the password for your LandGuard Kenya account. Click the button below to choose a new password. For your security, this link expires in <strong>1 hour</strong>.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="border-radius:10px;background-color:#f0a800;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:800;color:#002147;text-decoration:none;">
                      Reset My Password
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#8d7f5e;text-transform:uppercase;letter-spacing:0.8px;">
                Or copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 24px;padding:12px 14px;background-color:#f8f7f5;border:1px solid #e7e3da;border-radius:8px;font-family:Consolas,monospace;font-size:12px;line-height:1.5;word-break:break-all;color:#002147;">
                ${safeUrl}
              </p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#8d7f5e;border-top:1px solid #e7e3da;padding-top:16px;">
                If you did not request a password reset, you can safely ignore this email — your LandGuard credentials remain unchanged.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
    if (process.env.NODE_ENV === 'test') {
        return { sent: false, mode: 'test' };
    }

    if (!isSmtpConfigured()) {
        console.log('\n======================================================');
        console.log('EMAIL SIMULATION SYSTEM (LandGuard - SMTP not configured)');
        console.log(`TO: ${to}`);
        console.log(`RESET LINK: ${resetUrl}`);
        console.log('======================================================\n');
        return { sent: false, mode: 'console_fallback' };
    }

    const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const smtpSecure = process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : smtpPort === 465;
    const smtpUser = process.env.SMTP_USER.trim();
    const smtpPass = normalizeSmtpPassword(process.env.SMTP_PASS);
    const smtpFrom = (process.env.SMTP_FROM || `"LandGuard Kenya" <${smtpUser}>`).trim();

    const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
            user: smtpUser,
            pass: smtpPass
        }
    });

    const text = [
        `Hello ${name || 'LandGuard Member'},`,
        '',
        'We received a request to reset your LandGuard Kenya password.',
        'Open the link below within 1 hour to choose a new password:',
        resetUrl,
        '',
        'If you did not request this, you can safely ignore this email.'
    ].join('\n');

    const info = await transporter.sendMail({
        from: smtpFrom,
        to,
        subject: 'Reset Your LandGuard Kenya Password',
        text,
        html: buildPasswordResetEmailHtml({ name, resetUrl })
    });

    return {
        sent: true,
        mode: 'smtp',
        messageId: info.messageId
    };
};

module.exports = {
    normalizeSmtpPassword,
    escapeHtml,
    isSmtpConfigured,
    buildPasswordResetEmailHtml,
    sendPasswordResetEmail
};
