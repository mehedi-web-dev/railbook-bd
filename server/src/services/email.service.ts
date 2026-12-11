import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const escapeHtml = (v: string): string =>
  v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export interface EmailSendResult {
  delivered: boolean;
  reason?: 'SMTP_NOT_CONFIGURED' | 'SEND_FAILED';
  errorMessage?: string;
}

export interface VerificationEmailInput {
  to: string;
  userName: string;
  verificationUrl: string;
}

export interface PasswordResetEmailInput {
  to: string;
  userName: string;
  resetUrl: string;
}

export interface TemplatedEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailService {
  isConfigured(): boolean;
  verifyConnection(): Promise<{ verified: boolean; reason?: string }>;
  sendVerificationEmail(
    input: VerificationEmailInput
  ): Promise<EmailSendResult>;
  sendPasswordResetEmail(
    input: PasswordResetEmailInput
  ): Promise<EmailSendResult>;
  sendTemplatedEmail(input: TemplatedEmailInput): Promise<EmailSendResult>;
}

class SmtpEmailService implements EmailService {
  isConfigured(): boolean {
    const pass = env.SMTP_PASSWORD ?? env.SMTP_PASS;
    return Boolean(env.SMTP_HOST && env.SMTP_USER && pass);
  }

  private createTransport() {
    const pass = env.SMTP_PASSWORD ?? env.SMTP_PASS;
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: Boolean(env.SMTP_SECURE),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      tls: { minVersion: 'TLSv1.2' },
      auth: {
        user: env.SMTP_USER,
        pass,
      },
    });
  }

  async verifyConnection(): Promise<{ verified: boolean; reason?: string }> {
    if (!this.isConfigured()) {
      return { verified: false, reason: 'SMTP_NOT_CONFIGURED' };
    }
    try {
      const transporter = this.createTransport();
      await transporter.verify();
      return { verified: true };
    } catch (err) {
      return {
        verified: false,
        reason: err instanceof Error ? err.message : 'SMTP verification failed',
      };
    }
  }

  private getFromAddress(): string {
    const email = env.SMTP_FROM_EMAIL ?? env.EMAIL_FROM;
    return `"${env.SMTP_FROM_NAME}" <${email}>`;
  }

  async sendTemplatedEmail(
    input: TemplatedEmailInput
  ): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    try {
      const transporter = this.createTransport();
      await transporter.sendMail({
        from: this.getFromAddress(),
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      return { delivered: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SMTP delivery failed';
      return {
        delivered: false,
        reason: 'SEND_FAILED',
        errorMessage: msg,
      };
    }
  }

  async sendVerificationEmail(
    input: VerificationEmailInput
  ): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      console.warn(
        '📧 Verification email skipped: SMTP credentials are not configured.'
      );
      return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    const safeName = escapeHtml(input.userName);
    const safeUrl = escapeHtml(input.verificationUrl);
    return this.sendTemplatedEmail({
      to: input.to,
      subject: 'RailBook BD — Verify Your Email',
      html: `<p>Hello ${safeName},</p><p>Verify your email by opening: <a href="${safeUrl}">Verify Email</a></p>`,
      text: `Hello ${input.userName}, verify your email: ${input.verificationUrl}`,
    });
  }

  async sendPasswordResetEmail(
    input: PasswordResetEmailInput
  ): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      console.warn(
        '📧 Password reset email skipped: SMTP credentials are not configured.'
      );
      return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    const safeName = escapeHtml(input.userName);
    const safeUrl = escapeHtml(input.resetUrl);
    return this.sendTemplatedEmail({
      to: input.to,
      subject: 'RailBook BD — Password Reset Request',
      html: `<p>Hello ${safeName},</p><p>Reset your password: <a href="${safeUrl}">Reset Password</a></p>`,
      text: `Hello ${input.userName}, reset your password: ${input.resetUrl}`,
    });
  }
}

export const emailService: EmailService = new SmtpEmailService();
