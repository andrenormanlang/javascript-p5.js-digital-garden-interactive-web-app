import { GoogleGenAI } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

let client;

// Asks Gemini for one JSON object
export async function askForJson(systemPrompt, userPrompt) {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await client.models.generateContent({
    model: MODEL,
    contents: userPrompt,
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
  });

  const json = response.text?.match(/\{[\s\S]*\}/);
  if (!json) throw new Error("No valid JSON found in the AI response");
  return JSON.parse(json[0]);
}
