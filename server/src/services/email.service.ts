import { env } from '../config/env.js';

export interface EmailSendResult {
  delivered: boolean;
  reason?: 'SMTP_NOT_CONFIGURED';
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

export interface EmailService {
  isConfigured(): boolean;
  sendVerificationEmail(
    input: VerificationEmailInput
  ): Promise<EmailSendResult>;
  sendPasswordResetEmail(
    input: PasswordResetEmailInput
  ): Promise<EmailSendResult>;
}

class SmtpEmailService implements EmailService {
  isConfigured(): boolean {
    return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
  }

  async sendVerificationEmail(
    input: VerificationEmailInput
  ): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      console.warn(
        `📧 Verification email skipped for ${input.to}: SMTP credentials are not configured.`
      );
      return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    // SMTP transport integration point (tokens/URLs are never logged)
    return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  async sendPasswordResetEmail(
    input: PasswordResetEmailInput
  ): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      console.warn(
        `📧 Password reset email skipped for ${input.to}: SMTP credentials are not configured.`
      );
      return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
    }

    // SMTP transport integration point (reset tokens/URLs are never logged)
    return { delivered: false, reason: 'SMTP_NOT_CONFIGURED' };
  }
}

export const emailService: EmailService = new SmtpEmailService();
