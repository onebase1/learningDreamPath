import { OpenAI } from "openai";

// Server-only OpenAI client. Never import this file from "use client" components.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "missing-openai-api-key",
});

export default openai;
