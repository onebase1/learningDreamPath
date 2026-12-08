import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { contactRateLimit } from '@/lib/rate-limit';
import { escapeHtml } from '@/lib/sanitize';

export async function POST(request: NextRequest) {
  const rateLimitResponse = contactRateLimit(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Email service is not configured' },
        { status: 503 }
      );
    }
    const resend = new Resend(apiKey);
    const body = await request.json();
    const { firstName, lastName, email, subject, message } = body ?? {};

    if (!firstName || !lastName || !email || !subject || !message) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (typeof email !== 'string' || !emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    if (typeof message !== 'string' || message.length > 1000) {
      return NextResponse.json(
        { error: 'Message too long (max 1000 characters)' },
        { status: 400 }
      );
    }

    const safeFirst = escapeHtml(String(firstName).slice(0, 100));
    const safeLast = escapeHtml(String(lastName).slice(0, 100));
    const safeEmail = escapeHtml(email.slice(0, 200));
    const safeSubject = escapeHtml(String(subject).slice(0, 200));
    const safeMessage = escapeHtml(message);

    // Send notification to support team
    await resend.emails.send({
      from: 'no-reply@dreampathlearning.com',
      to: 'support@dreampathlearning.com',
      subject: `New Contact Form Submission: ${safeSubject}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>From:</strong> ${safeFirst} ${safeLast}</p>
        <p><strong>Email:</strong> ${safeEmail}</p>
        <p><strong>Subject:</strong> ${safeSubject}</p>
        <p><strong>Message:</strong></p>
        <p>${safeMessage}</p>
      `,
    });

    // Send confirmation email to user
    await resend.emails.send({
      from: 'no-reply@dreampathlearning.com',
      to: email,
      subject: 'We received your message - DreamPath Learning',
      html: `
        <h2>Thank you for contacting DreamPath Learning</h2>
        <p>Dear ${safeFirst},</p>
        <p>We have received your message and will get back to you as soon as possible.</p>
        <p>For reference, here&apos;s a copy of your message:</p>
        <p><strong>Subject:</strong> ${safeSubject}</p>
        <p><strong>Message:</strong></p>
        <p>${safeMessage}</p>
        <br>
        <p>Best regards,</p>
        <p>The DreamPath Learning Team</p>
      `,
    });

    return NextResponse.json({
      message: 'Contact form submitted successfully',
    });
  } catch (error) {
    console.error('[CONTACT_POST]', error);
    return NextResponse.json(
      { error: 'Failed to submit contact form' },
      { status: 500 }
    );
  }
}
