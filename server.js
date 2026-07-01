// Love Calculator — stateless backend (Node.js + Express).
// Privacy-first: NO database, NO persistence, request bodies are never logged.
import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import {
  calculateLove,
  buildMessage,
  tierOf,
  validate,
} from "./lib/calc.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "8kb" }));

// CORS — open here for demo; lock to your app origins in production.
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// --- Lightweight in-memory rate limiting (anonymous, no PII) ---
const HITS = new Map(); // ip -> { count, resetAt }
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;
function rateLimit(req, res, next) {
  const ip = req.ip || "anon";
  const now = Date.now();
  const rec = HITS.get(ip);
  if (!rec || now > rec.resetAt) {
    HITS.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }
  if (rec.count >= MAX_PER_WINDOW) {
    return res.status(429).json({ error: "RATE_LIMIT", details: ["Too many requests, slow down 💛"] });
  }
  rec.count++;
  next();
}

// --- The only stateful thing we keep: an anonymous counter (no inputs). ---
let totalCalculations = 0;

app.post("/api/calculate", rateLimit, (req, res) => {
  const { userA, userB } = req.body || {};
  const errors = validate(userA, userB);
  if (errors.length) {
    return res.status(400).json({ error: "VALIDATION", details: errors });
  }

  const score = calculateLove(userA, userB);
  const message = buildMessage(userA.name, userB.name, score);
  totalCalculations++; // anonymous count only

  // Nothing about the users is stored or logged. Response is ephemeral.
  res.json({
    score,
    tier: tierOf(score),
    message,
    names: { a: String(userA.name).trim(), b: String(userB.name).trim() },
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, totalCalculations, stored: "nothing" });
});

// Never cache the client assets — avoids stale JS/HTML after updates.
app.use(
  express.static(path.join(__dirname, "public"), {
    etag: false,
    lastModified: false,
    setHeaders: (res) => res.set("Cache-Control", "no-store, max-age=0"),
  })
);

app.listen(PORT, () => {
  console.log(`💘 Love Calculator running at http://localhost:${PORT}`);
});
