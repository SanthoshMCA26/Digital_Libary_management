const nodemailer = require("nodemailer");
const env = require("./env");

let transporter = null;

/**
 * Lazily initialize a Nodemailer transporter.
 * Uses SMTP when configured, or falls back to a non-network JSON transport in local dev.
 */
function getTransporter() {
  if (transporter) return transporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }

  return transporter;
}

/**
 * Send an email notification safely without crashing callers when SMTP is unconfigured.
 */
async function sendMail({ to, subject, text, html, replyTo }) {
  const client = getTransporter();
  const info = await client.sendMail({
    from: env.smtp.from,
    to,
    replyTo,
    subject,
    text,
    html,
  });

  if (!env.smtp.host && env.nodeEnv !== "test") {
    console.log(`[Mailer:dev-preview] To=${to} Subject="${subject}"`);
  }

  return info;
}

module.exports = { sendMail };
