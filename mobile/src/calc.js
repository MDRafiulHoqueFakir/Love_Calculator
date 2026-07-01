// Love Calculator — deterministic scoring engine (mirrors ../../lib/calc.js).
// Kept in-app so the mobile client works fully offline. Same inputs ALWAYS
// yield the same result. No randomness.

export const GENDERS = ["Male", "Female", "Non-binary", "Other"];

export function normalizeName(raw) {
  return String(raw ?? "").trim().toLowerCase().replace(/[^a-z]/g, "");
}

function asciiSum(name) {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return sum;
}

export function nameScore(rawA, rawB) {
  let a = asciiSum(normalizeName(rawA));
  let b = asciiSum(normalizeName(rawB));
  if (a === 0) for (const ch of String(rawA ?? "")) a += ch.codePointAt(0);
  if (b === 0) for (const ch of String(rawB ?? "")) b += ch.codePointAt(0);
  const combined = a + b;
  const blend = (a * b) % 101;
  return (combined + blend) % 101;
}

export function ageScore(ageA, ageB) {
  const gap = Math.abs(Number(ageA) - Number(ageB));
  return Math.max(0, 100 - gap * 5);
}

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

const NAME_RE = /^[A-Za-z][A-Za-z\s'-]*$/;

// Returns { name, meta } error strings ("" = ok) for one user.
export function userErrors(u) {
  const name = String(u.name ?? "").trim();
  const age = Number(u.age);
  const e = { name: "", meta: "" };
  if (!name) e.name = "Please enter a name 💛";
  else if (name.length > 40 || !NAME_RE.test(name)) e.name = "Letters, spaces, - and ' only";
  if (!u.gender) e.meta = "Pick an age (18–100) and gender";
  else if (!Number.isInteger(age) || age < 18 || age > 100) e.meta = "Age must be 18–100";
  return e;
}

export const TIER_COLOR = {
  "0-20": "#9aa7d0",
  "21-40": "#b79ced",
  "41-60": "#ff9ecb",
  "61-80": "#ff77a6",
  "81-100": "#ff4d7e",
};
