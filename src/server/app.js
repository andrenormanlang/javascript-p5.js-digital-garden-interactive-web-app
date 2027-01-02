import express from "express";
import { fileURLToPath } from "url";
import { generatePlant } from "./services/aiPlantGenerator.js";

const app = express();
// On Vercel the public folder is served without this server
app.use(express.static(fileURLToPath(new URL("../../public", import.meta.url))));

// Every AI request uses the owner's Gemini key, so visitors get a limited number per minute
const WINDOW = 60000;
const MAX_PER_VISITOR = 8;
const MAX_IN_TOTAL = 30;
let requestLog = [];

// Returns 0 if the visitor may go on, otherwise the seconds to wait
function secondsToWait(visitor) {
  const now = Date.now();
  requestLog = requestLog.filter(({ time }) => time > now - WINDOW);
  const own = requestLog.filter((entry) => entry.visitor === visitor);
  const full =
    own.length >= MAX_PER_VISITOR
      ? own
      : requestLog.length >= MAX_IN_TOTAL
      ? requestLog
      : null;
  if (full) return Math.max(1, Math.ceil(((full[0]?.time ?? now) + WINDOW - now) / 1000));

  requestLog.push({ visitor, time: now });
  return 0;
}

const aiRoute = (subject, generate) => async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "The AI is not set up yet." });
  }

  const visitor = req.get("x-real-ip") || req.ip;
  const retryAfter = secondsToWait(visitor);
  if (retryAfter) {
    return res.status(429).json({
      error: `Too many requests. Please try again in ${retryAfter} seconds.`,
      retryAfter,
    });
  }

  try {
    res.json(await generate());
  } catch (error) {
    console.error(`Error generating ${subject}:`, error.message);
    res.status(500).json({ error: `Failed to generate ${subject}` });
  }
};

app.post("/api/generate-plant", aiRoute("a plant", async () => ({ plant: await generatePlant() })));

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
