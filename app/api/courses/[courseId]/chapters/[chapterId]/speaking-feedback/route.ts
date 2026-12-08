// path: app/api/courses/[courseId]/chapters/[chapterId]/speaking-feedback/route.ts

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasActivePaidAccess } from "@/lib/access";
import { aiRateLimit } from "@/lib/rate-limit";
import OpenAI from "openai";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25MB (Whisper API limit)

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "missing-openai-api-key",
});

// Helper to rename the file to .webm
async function makeWebmFile(originalFile: File) {
  const arrayBuffer = await originalFile.arrayBuffer();
  const fileBuffer = Buffer.from(arrayBuffer);

  const newFile = new File([fileBuffer], "audio.webm", {
    type: "audio/webm",
  });
  return newFile;
}

const encoder = new TextEncoder();

export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string; chapterId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    if (!(await hasActivePaidAccess(userId))) {
      return NextResponse.json(
        { error: "An active DreamPath plan is required for AI speaking feedback." },
        { status: 403 }
      );
    }

    const { courseId, chapterId } = await params;

    const rateLimitResponse = await aiRateLimit(req, userId);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    if (!process.env.OPENAI_API_KEY) {
      return new NextResponse("OpenAI API key not configured", { status: 500 });
    }

    // 1) Get file + scenario from formData
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const scenario = formData.get("scenario") as string | null;

    if (!audioFile || !scenario) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    if (audioFile.size > MAX_AUDIO_BYTES) {
      return new NextResponse("Audio file too large (max 25MB)", { status: 413 });
    }

    if (audioFile.type && !audioFile.type.startsWith("audio/") && audioFile.type !== "application/octet-stream") {
      return new NextResponse("Invalid audio file type", { status: 400 });
    }

    // 2) Convert to .webm so Whisper recognizes it
    const webmFile = await makeWebmFile(audioFile);

    // 3) Whisper STT
    const transcription = await openai.audio.transcriptions.create({
      file: webmFile,
      model: "whisper-1",
    });
    const cleanTranscription = transcription.text.replace(/<[^>]*>/g, "").trim();

    // 4) GPT Streaming
    const safeScenario = scenario.slice(0, 4000);
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      stream: true,
      messages: [
        {
          role: "system",
          content: `
          You are the patient/parent in an OET clinical roleplay scenario.
          Scenario context: ${safeScenario}
          Healthcare professional said: "${cleanTranscription}"
          Respond naturally in character and keep it concise and realistic (~50 words).
          `,
        },
        {
          role: "user",
          content: cleanTranscription,
        },
      ],
      temperature: 0.7,
      max_tokens: 150,
    });

    // 5) Send streaming response to client
    const stream = new ReadableStream({
      async start(controller) {
        try {
          let finalText = "";
          for await (const part of completion) {
            const textChunk = part.choices[0]?.delta?.content || "";
            if (textChunk) {
              controller.enqueue(encoder.encode(textChunk));
              finalText += textChunk;
            }
          }

          // 6) Store the final text + user's transcription in DB
          const progress = await db.courseProgress.findUnique({
            where: {
              userId_courseId: {
                userId,
                courseId,
              },
            },
          });
          const currentAttempt = progress?.attempts || 1;

          await db.userAnswer.upsert({
            where: {
              userId_chapterId_questionId_attemptNumber: {
                userId,
                chapterId,
                questionId: chapterId,
                attemptNumber: currentAttempt,
              },
            },
            update: {
              answer: cleanTranscription,
              feedback: finalText,
            },
            create: {
              userId,
              chapterId,
              questionId: chapterId,
              isTemporary: true,
              courseId,
              attemptNumber: currentAttempt,
              answer: cleanTranscription,
              feedback: finalText,
            },
          });

          controller.close();
        } catch (err) {
          console.error("[SPEAKING_FEEDBACK_STREAM_ERROR]", err);
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("[SPEAKING_FEEDBACK_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
