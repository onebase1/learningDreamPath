import OpenAI from 'openai';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { hasActivePaidAccess } from '@/lib/access';
import { aiRateLimit } from '@/lib/rate-limit';

const MAX_MESSAGES = 30;
const MAX_ROLEPLAY_CARD_LENGTH = 4000;

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    if (!(await hasActivePaidAccess(userId))) {
      return NextResponse.json(
        { error: "An active DreamPath plan is required for AI roleplay." },
        { status: 403 }
      );
    }

    const rateLimitResponse = await aiRateLimit(req, userId);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    if (!process.env.OPENAI_API_KEY) {
      return new NextResponse("OpenAI API key not configured", { status: 500 });
    }

    const body = await req.json();
    const { messages, roleplayCard } = body ?? {};

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
      return new NextResponse("Invalid messages payload", { status: 400 });
    }

    const safeRoleplayCard =
      typeof roleplayCard === "string"
        ? roleplayCard.slice(0, MAX_ROLEPLAY_CARD_LENGTH)
        : "";

    const sanitizedMessages = messages
      .filter(
        (m: any) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string"
      )
      .map((m: any) => ({
        role: m.role as "user" | "assistant",
        content: m.content.slice(0, 4000),
      }));

    if (sanitizedMessages.length === 0) {
      return new NextResponse("No valid messages provided", { status: 400 });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a parent in an emergency room. ${safeRoleplayCard}`,
        },
        ...sanitizedMessages,
      ],
      stream: true,
      temperature: 0.7,
      max_tokens: 500,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || "";
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (err) {
          console.error("[ROLEPLAY_STREAM_ERROR]", err);
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("[ROLEPLAY_STREAM_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
