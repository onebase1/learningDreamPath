import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { email, content, subject } = await req.json();

    if (!email || !content || !subject) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Strip HTML tags for plain text version
    const plainTextContent = content.replace(/<[^>]+>/g, '');

    const data = await resend.emails.send({
      from: 'DreamPath Learning <noreply@dreampath-platform.com>',
      to: [email],
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Your OET Writing Assignment</h2>
          <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            ${content}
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