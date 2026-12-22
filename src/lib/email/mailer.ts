import nodemailer from 'nodemailer';
import type Transporter from 'nodemailer/lib/mailer';
import {
  getGmailAppPassword,
  getGmailMailId,
  isEmailConfigured,
} from '@/lib/env';
import { SITE_NAME } from '@/lib/site';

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

export function senderAddress(): { name: string; address: string } {
  return { name: SITE_NAME, address: getGmailMailId() ?? '' };
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  if (!isEmailConfigured()) {
    throw new Error('Email is not configured');
  }

  await getTransporter().sendMail({
    // The name is fixed here so an env var copied from another project can't rebrand our mail.
    from: senderAddress(),
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}
