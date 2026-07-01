# Love Calculator 💘

A privacy-first, Valentine-themed love-compatibility app. Enter two people's
**name, age, and gender**, and get a deterministic love-match percentage with a
personalized message — wrapped in a soft, pastel, "bubble" UI.

> **Deterministic:** the same inputs always produce the same result.
> **Privacy-first:** no database, no accounts, nothing about users is stored or logged.

---

## Project layout

```
Calculator/
├─ .claude/launch.json     # preview config (name: "love-calculator")
├─ package.json
├─ server.js               # stateless Express API + static host
├─ lib/
│  └─ calc.js              # deterministic scoring engine (single source of truth)
├─ public/                 # web client (mobile-first)
│  ├─ index.html
│  └─ app.js
├─ mobile/                 # React Native / Expo app (iOS, Android, Web)
└─ README.md
```

This is a standalone project — unrelated to any other project in the workspace.

---

## Run the web app + API

Requires Node 18+.

```bash
npm install
npm start
# → http://localhost:3000
```

Set a custom port with `PORT=4000 npm start`.

## Run the mobile app (Expo)

See [`mobile/README.md`](mobile/README.md). In short:

```bash
cd mobile
npm install
npm start        # press i (iOS), a (Android), or w (Web)
```

---

## How the score works

Final score is a weighted, clamped blend of three sub-scores (all 0–100):

```
LoveScore = round( 0.50 * NameScore     // order-independent ASCII fingerprint of both names
                 + 0.30 * AgeScore      // closer ages score higher (−5 per year of gap)
                 + 0.20 * GenderScore )  // gender-neutral & inclusive; no pairing is privileged
```

The authoritative implementation lives in [`lib/calc.js`](lib/calc.js); the web
and mobile clients mirror it as an offline fallback so results always agree.

### Message tiers

| Score | Message |
|---|---|
| 0–20% | It's a tough match. Maybe just friends? |
| 21–40% | There's potential, but work on communication. |
| 41–60% | A balanced connection. Nurture it. |
| 61–80% | Strong chemistry! You complement each other. |
| 81–100% | A perfect match! Soulmates detected. |

Messages are personalized: `"Alex and Jordan: Strong chemistry! ..."`.

---

## API

### `POST /api/calculate`

**Request**
```json
{
  "userA": { "name": "Alex",   "age": 27, "gender": "Non-binary" },
  "userB": { "name": "Jordan", "age": 29, "gender": "Female" }
}
```

**Response `200`**
```json
{
  "score": 71,
  "tier": "61-80",
  "message": "Alex and Jordan: Strong chemistry! You complement each other.",
  "names": { "a": "Alex", "b": "Jordan" }
}
```

**Validation `400`**
```json
{ "error": "VALIDATION", "details": ["userA.age must be an integer between 18 and 100"] }
```

**Rate limit `429`** — 60 requests/min per IP.

### `GET /api/health`
```json
{ "ok": true, "totalCalculations": 3, "stored": "nothing" }
```

Only an anonymous counter is kept in memory. **No input data is ever persisted or logged.**

---

## Input rules

| Field | Rule |
|---|---|
| Name | 1–40 chars; letters, spaces, `-`, `'` |
| Age | integer, 18–100 |
| Gender | `Male` \| `Female` \| `Non-binary` \| `Other` |

The web client validates on submit, showing inline errors (and a shake) instead
of disabling the button.

---

## Tech

- **Backend:** Node.js + Express (stateless, serverless-friendly)
- **Web client:** vanilla HTML/CSS/JS, mobile-first, `prefers-reduced-motion` aware
- **Mobile:** React Native + Expo (`mobile/`)
- **Theme:** pastel pink/purple/white, capsule "soft bubble" buttons, animated reveal

## License

MIT © Md. Rafiul Hoque Fakir
