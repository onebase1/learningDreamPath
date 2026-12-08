import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { contactRateLimit } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/sanitize";

export async function POST(req: NextRequest) {
  const rateLimitResponse = contactRateLimit(req);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return new NextResponse("Email service not configured", { status: 503 });
    }
    const resend = new Resend(apiKey);
    const user = await currentUser();

    if (!user || !user.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { content, subject } = await req.json();

    if (!content || !subject || typeof content !== "string" || typeof subject !== "string") {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Always send to the authenticated user's own Clerk email to prevent open email relay abuse
    const recipientEmail = user.emailAddresses?.[0]?.emailAddress;
    if (!recipientEmail) {
      return new NextResponse("User email not found", { status: 400 });
    }

    const plainTextContent = content.replace(/<[^>]+>/g, "").slice(0, 20000);
    const safeHtmlContent = escapeHtml(plainTextContent).replace(/\n/g, "<br />");
    const safeSubject = subject.replace(/[\r\n]/g, " ").slice(0, 200);

    const data = await resend.emails.send({
      from: 'DreamPath Learning <no-reply@dreampathlearning.com>',
      to: [recipientEmail],
      subject: safeSubject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Your OET Writing Assignment</h2>
          <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            ${safeHtmlContent}
          </div>
          <p style="color: #666; font-size: 14px;">
            This email was sent from DreamPath Learning Platform.
          </p>
        </div>
      `,
      text: `Your OET Writing Assignment\n\n${plainTextContent}\n\nThis email was sent from DreamPath Learning Platform.`,
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error sending email:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
