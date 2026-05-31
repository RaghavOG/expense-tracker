import nodemailer from 'nodemailer';
import type Transporter from 'nodemailer/lib/mailer';
import {
  getGmailAppPassword,
  getGmailFrom,
  getGmailMailId,
  isPasswordResetEmailConfigured,
} from '@/lib/env';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  const user = getGmailMailId();
  const pass = getGmailAppPassword();
  if (!user || !pass) {
    throw new Error('Gmail is not configured. Set GMAIL_MAIL_ID and GMAIL_APP_PASSWORD in .env');
  }

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });

  return transporter;
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  if (!isPasswordResetEmailConfigured()) {
    throw new Error('Email is not configured');
  }

  const from = getGmailFrom() ?? getGmailMailId();
  await getTransporter().sendMail({
    from,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}
