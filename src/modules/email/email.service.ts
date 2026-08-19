import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    const smtpHost = process.env.SMTP_HOST || 'smtp.ethereal.email';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpUser = process.env.SMTP_USER || '';
    const smtpPass = process.env.SMTP_PASS || '';

    this.transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined,
    });
  }

  async sendUserRegistrationEmail(user: { name: string; email: string; category?: string; company?: string; owner?: string }, ownerEmail?: string) {
    const fromAddress = process.env.SMTP_FROM || 'no-reply@fluidlogix.com';
    const recipientEmails = [user.email];

    if (ownerEmail && ownerEmail !== user.email) {
      recipientEmails.push(ownerEmail);
    }

    const subject = `Welcome to FluidLogix - Account Registered (${user.category || 'User'})`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #2563eb;">Welcome to FluidLogix Platform!</h2>
        <p>Hello <strong>${user.name}</strong>,</p>
        <p>Your account has been successfully registered on the FluidLogix Logistics & Fleet Management system.</p>
        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Name:</strong> ${user.name}</p>
          <p style="margin: 5px 0;"><strong>Email:</strong> ${user.email}</p>
          <p style="margin: 5px 0;"><strong>Category:</strong> ${user.category || 'N/A'}</p>
          ${user.company ? `<p style="margin: 5px 0;"><strong>Company:</strong> ${user.company}</p>` : ''}
          ${user.owner ? `<p style="margin: 5px 0;"><strong>Owner/Partner:</strong> ${user.owner}</p>` : ''}
        </div>
        <p>You can now log in to your account using your registered email and password.</p>
        <br />
        <p style="font-size: 12px; color: #6b7280;">This is an automated notification from FluidLogix Admin HQ.</p>
      </div>
    `;

    try {
      this.logger.log(`Sending registration notification email to: ${recipientEmails.join(', ')}`);
      
      // If SMTP credentials are present, attempt transport; otherwise log notification
      if (process.env.SMTP_USER) {
        await this.transporter.sendMail({
          from: `"FluidLogix Admin" <${fromAddress}>`,
          to: recipientEmails.join(', '),
          subject,
          html: htmlContent,
        });
        this.logger.log(`✅ Email sent successfully to ${recipientEmails.join(', ')}`);
      } else {
        this.logger.log(`[Email Mock Service] Simulated email dispatch to [${recipientEmails.join(', ')}] for subject: "${subject}"`);
      }
      return { success: true, recipients: recipientEmails };
    } catch (error: any) {
      this.logger.error(`Failed to send registration email: ${error.message}`, error.stack);
      return { success: false, error: error.message };
    }
  }
}
