import { GoogleGenAI } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Google's servers are sometimes busy for a moment. The garden waits 25 seconds, so late failures aren't repeated.
const BUSY = [500, 503];
const PAUSES = [800, 2000]; // Milliseconds before the second and the third try
const LAST_RETRY = 10000;

export async function patiently(ask, pauses = PAUSES) {
  const start = Date.now();
  for (let tries = 0; ; tries++) {
    try {
      return await ask();
    } catch (error) {
      const retry = BUSY.includes(error.status) && tries < pauses.length && Date.now() - start < LAST_RETRY;
      if (!retry) throw error;
      await new Promise((done) => setTimeout(done, pauses[tries]));
    }
  }
}

let client;

// Asks Gemini for one JSON object that follows a JSON schema
export async function askForJson(systemPrompt, userPrompt, schema) {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await patiently(() => client.models.generateContent({
    model: MODEL,
    contents: userPrompt,
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseJsonSchema: schema,
    },
  }));

  const json = response.text?.match(/\{[\s\S]*\}/);
  if (!json) throw new Error("No valid JSON found in the AI response");
  return JSON.parse(json[0]);
}
