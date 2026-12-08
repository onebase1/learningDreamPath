import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { contactRateLimit } from '@/lib/rate-limit';
import { escapeHtml } from '@/lib/sanitize';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    const {
      firstName,
      lastName,
      email,
      phone,
      qualification,
      specialization,
      yearsExperience,
      teachingExperience,
    } = body ?? {};

    if (!firstName || !lastName || !email || !qualification || !specialization) {
      return NextResponse.json(
        { error: 'Required fields are missing' },
        { status: 400 }
      );
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    const safeFirst = escapeHtml(String(firstName).slice(0, 100));
    const safeLast = escapeHtml(String(lastName).slice(0, 100));
    const safeEmail = escapeHtml(email.slice(0, 200));
    const safePhone = escapeHtml(String(phone ?? '').slice(0, 50));
    const safeQual = escapeHtml(String(qualification).slice(0, 200));
    const safeSpec = escapeHtml(String(specialization).slice(0, 200));
    const safeYears = escapeHtml(String(yearsExperience ?? '').slice(0, 50));
    const safeTeaching = escapeHtml(String(teachingExperience ?? '').slice(0, 3000));

    // Send notification to admin
    await resend.emails.send({
      from: 'no-reply@dreampathlearning.com',
      to: 'support@dreampathlearning.com',
      subject: `New Tutor Application: ${safeFirst} ${safeLast}`,
      html: `
        <h2>New Tutor Application</h2>
        <h3>Personal Information</h3>
        <p><strong>Name:</strong> ${safeFirst} ${safeLast}</p>
        <p><strong>Email:</strong> ${safeEmail}</p>
        <p><strong>Phone:</strong> ${safePhone}</p>

        <h3>Professional Background</h3>
        <p><strong>Qualification:</strong> ${safeQual}</p>
        <p><strong>Specialization:</strong> ${safeSpec}</p>
        <p><strong>Years of Experience:</strong> ${safeYears}</p>

        <h3>Teaching Experience</h3>
        <p>${safeTeaching}</p>

        <h3>Technical Setup</h3>
        <p><strong>Has Webcam:</strong> ${body.hasWebcam ? 'Yes' : 'No'}</p>
        <p><strong>Has Headset:</strong> ${body.hasHeadset ? 'Yes' : 'No'}</p>
      `,
    });

    // Send confirmation to applicant
    await resend.emails.send({
      from: 'no-reply@dreampathlearning.com',
      to: email,
      subject: 'Your Tutor Application - DreamPath Learning',
      html: `
        <h2>Thank you for your application</h2>
        <p>Dear ${safeFirst},</p>
        <p>We have received your application to join DreamPath Learning as a tutor. Our team will review your application and get back to you within 5 business days.</p>
        <p>If you have any questions in the meantime, please don&apos;t hesitate to contact us at support@dreampathlearning.com.</p>
        <br>
        <p>Best regards,</p>
        <p>The DreamPath Learning Team</p>
      `,
    });

    return NextResponse.json({
      message: 'Application submitted successfully',
    });
  } catch (error) {
    console.error('[TUTOR_APPLICATION_POST]', error);
    return NextResponse.json(
      { error: 'Failed to submit application' },
      { status: 500 }
    );
  }
}
