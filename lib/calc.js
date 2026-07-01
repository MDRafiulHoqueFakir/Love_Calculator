// Love Calculator — deterministic scoring engine.
// Single source of truth shared by the backend (and mirrored client-side as a
// fallback). Same inputs ALWAYS yield the same result. No randomness.

export const GENDERS = ["Male", "Female", "Non-binary", "Other"];

export function normalizeName(raw) {
  return String(raw ?? "").trim().toLowerCase().replace(/[^a-z]/g, "");
}

// Order-independent ASCII fingerprint of a normalized name.
function asciiSum(name) {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return sum;
}

// 50% weight — names. Falls back to raw code points if normalization empties
// the name (e.g. non-Latin / emoji), so the result is always defined.
export function nameScore(rawA, rawB) {
  let a = asciiSum(normalizeName(rawA));
  let b = asciiSum(normalizeName(rawB));
  if (a === 0) for (const ch of String(rawA ?? "")) a += ch.codePointAt(0);
  if (b === 0) for (const ch of String(rawB ?? "")) b += ch.codePointAt(0);
  const combined = a + b;        // order-independent
  const blend = (a * b) % 101;   // non-linear texture, 0..100
  return (combined + blend) % 101; // 0..100
}

// 30% weight — age compatibility. Closer ages score higher.
export function ageScore(ageA, ageB) {
  const gap = Math.abs(Number(ageA) - Number(ageB));
  return Math.max(0, 100 - gap * 5); // 0..100
}

// 20% weight — gender-neutral, inclusive. No pairing is privileged.
export function genderScore(gA, gB) {
  return gA === gB ? 88 : 92;
}

export function calculateLove(userA, userB) {
  const n = nameScore(userA.name, userB.name);
  const a = ageScore(userA.age, userB.age);
  const g = genderScore(userA.gender, userB.gender);
  const raw = 0.5 * n + 0.3 * a + 0.2 * g;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function tierOf(score) {
  if (score <= 20) return "0-20";
  if (score <= 40) return "21-40";
  if (score <= 60) return "41-60";
  if (score <= 80) return "61-80";
  return "81-100";
}

const TIER_MESSAGE = {
  "0-20": "It's a tough match. Maybe just friends?",
  "21-40": "There's potential, but work on communication.",
  "41-60": "A balanced connection. Nurture it.",
  "61-80": "Strong chemistry! You complement each other.",
  "81-100": "A perfect match! Soulmates detected.",
};

export function buildMessage(nameA, nameB, score) {
  const a = String(nameA ?? "").trim();
  const b = String(nameB ?? "").trim();
  return `${a} and ${b}: ${TIER_MESSAGE[tierOf(score)]}`;
}

// Validation — mirrors the spec's input rules. Returns an array of errors.
export function validate(userA, userB) {
  const errors = [];
  const NAME_RE = /^[A-Za-z][A-Za-z\s'-]*$/;

  for (const [key, u] of [["userA", userA], ["userB", userB]]) {
    if (!u || typeof u !== "object") {
      errors.push(`${key} is required`);
      continue;
    }
    const name = String(u.name ?? "").trim();
    if (name.length < 1 || name.length > 40 || !NAME_RE.test(name)) {
      errors.push(`${key}.name must be 1-40 letters (spaces, - and ' allowed)`);
    }
    const age = Number(u.age);
    if (!Number.isInteger(age) || age < 18 || age > 100) {
      errors.push(`${key}.age must be an integer between 18 and 100`);
    }
    if (!GENDERS.includes(u.gender)) {
      errors.push(`${key}.gender must be one of: ${GENDERS.join(", ")}`);
    }
  }
  return errors;
}
