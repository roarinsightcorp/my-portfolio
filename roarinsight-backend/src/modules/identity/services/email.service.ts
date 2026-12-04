import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  constructor(private readonly configService: ConfigService) {}

  assertConfigured(): void {
    if (
      !this.configService.get<string>('RESEND_API_KEY')?.trim() ||
      !this.configService.get<string>('EMAIL_FROM')?.trim()
    ) {
      throw new ServiceUnavailableException(
        'Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.',
      );
    }
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const link = this.createFrontendLink('/verify-email', token);
    await this.sendEmail(
      email,
      'Verify your RoarInsight account',
      `<p>Confirm your email address to finish setting up your account.</p><p><a href="${this.escapeHtml(link)}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
    );
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const link = this.createFrontendLink('/reset-password', token);
    await this.sendEmail(
      email,
      'Reset your RoarInsight password',
      `<p>We received a request to reset your password.</p><p><a href="${this.escapeHtml(link)}">Reset password</a></p><p>This link expires in one hour. If you did not request this, you can ignore this email.</p>`,
    );
  }

  async sendPaymentLinkEmail(
    email: string,
    input: {
      customerName: string;
      invoiceNumber: string;
      currency: 'NGN' | 'USD';
      amountRemaining: number;
      paymentUrl: string;
      expiresAt: Date;
    },
  ): Promise<void> {
    const amount = new Intl.NumberFormat(
      input.currency === 'NGN' ? 'en-NG' : 'en-US',
      {
        style: 'currency',
        currency: input.currency,
        maximumFractionDigits: 0,
      },
    ).format(input.amountRemaining);
    const paymentUrl = this.escapeHtml(input.paymentUrl);
    const expiresAt = input.expiresAt.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    await this.sendEmail(
      email,
      `Payment link for invoice ${input.invoiceNumber}`,
      `<p>Hello ${this.escapeHtml(input.customerName)},</p><p>A secure payment link is ready for invoice <strong>${this.escapeHtml(input.invoiceNumber)}</strong>.</p><p>Outstanding balance: <strong>${amount} (${input.currency})</strong></p><p><a href="${paymentUrl}">Review and pay invoice</a></p><p>If the button does not work, copy this link into your browser:<br><a href="${paymentUrl}">${paymentUrl}</a></p><p>This link expires on ${expiresAt}. If you have already paid, you can ignore this email.</p>`,
    );
  }

  async sendTransactionalEmail(
    email: string,
    subject: string,
    body: string,
  ): Promise<void> {
    await this.sendEmail(email, subject, `<pre>${this.escapeHtml(body)}</pre>`);
  }

  private createFrontendLink(path: string, token: string): string {
    const frontendUrl =
      this.configService.getOrThrow<string>('app.frontendUrl');
    const url = new URL(path, `${frontendUrl.replace(/\/+$/, '')}/`);
    url.searchParams.set('token', token);
    return url.toString();
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/'/g, '&#39;');
  }

  private async sendEmail(
    email: string,
    subject: string,
    html: string,
  ): Promise<void> {
    this.assertConfigured();

    const apiKey = this.configService.getOrThrow<string>('RESEND_API_KEY');
    const from = this.configService.getOrThrow<string>('EMAIL_FROM');
    let response: Response;

    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [email], subject, html }),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Email provider is currently unavailable. Try again later.',
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Email provider could not deliver the message. Check its configuration.',
      );
    }
  }
}
