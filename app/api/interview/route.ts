import { NextRequest, NextResponse } from 'next/server';
import openai from '@/lib/openaiClient';
import { db } from '@/lib/db';
import { aiRateLimit } from '@/lib/rate-limit';
import { auth } from "@clerk/nextjs/server";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimitResponse = await aiRateLimit(request, userId);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OpenAI API key is not configured.' }, { status: 500 });
    }

    // Parse the incoming request data
    const { jobPosition, jobDesc, jobExperience } = await request.json();

    if (!jobPosition || !jobDesc || jobExperience === undefined || jobExperience === null || jobExperience === '') {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    }

    const parsedExperience = Number.parseInt(String(jobExperience), 10);
    if (Number.isNaN(parsedExperience) || parsedExperience < 0) {
      return NextResponse.json({ error: 'Invalid years of experience.' }, { status: 400 });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      max_tokens: 1500,
      messages: [
        {
          role: 'system',
          content: 'You are an AI interviewer. Respond ONLY with valid JSON containing a "questions" array of 5 objects with "question" and "answer" fields.',
        },
        {
          role: 'user',
          content: `Generate 5 relevant interview questions with model answers for a ${jobPosition} position with the following description: ${jobDesc}. The candidate has ${parsedExperience} years of experience.`,
        },
      ],
    });

    const content = completion.choices[0].message?.content;

    if (content) {
      const jsonStartIndex = content.indexOf('{');
      const jsonEndIndex = content.lastIndexOf('}') + 1;
      const jsonString = jsonStartIndex !== -1 && jsonEndIndex > jsonStartIndex
        ? content.slice(jsonStartIndex, jsonEndIndex)
        : content;

      try {
        const parsedJson = JSON.parse(jsonString);

        // Save the parsed JSON to the database
        const savedInterview = await db.mockInterview.create({
          data: {
            jsonMockResp: JSON.stringify(parsedJson),
            jobPosition,
            jobDesc,
            jobExperience: parsedExperience,
            createdBy: userId,
          },
        });

        return NextResponse.json(savedInterview);
      } catch (jsonError) {
        console.error("Failed to parse JSON or save to database:", jsonError);
        return NextResponse.json({ error: 'Failed to process interview data.' }, { status: 500 });
      }
    } else {
      return NextResponse.json({ error: 'No content returned from OpenAI.' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error generating interview data:', error);
    return NextResponse.json({ error: 'An error occurred while processing the interview data.' }, { status: 500 });
  }
}
