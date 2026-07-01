# Love Calculator — Mobile (Expo)

The native iOS / Android / Web client, built with **React Native + Expo**. It
shares the exact deterministic scoring logic used by the backend, so results
match the web app everywhere.

## Run

Requires Node 18+ and the Expo tooling (installed on first `npm start`).

```bash
npm install
npm start
```

Then:
- press **`i`** → iOS simulator (macOS + Xcode)
- press **`a`** → Android emulator / connected device
- press **`w`** → open in the browser (React Native Web)
- or scan the QR code with the **Expo Go** app on your phone

## What's inside

| File | Purpose |
|---|---|
| `App.js` | Whole app: 2-step flow, bubble buttons, animated reveal, gender sheet, share |
| `src/calc.js` | Deterministic scoring engine (mirrors `../lib/calc.js`) |
| `app.json` | Expo config (name, icons, bundle IDs) |

## Features

- **Step 1** — two "bubble" cards (You 💗 / Them 💜): name, age (18–100),
  gender via a rounded bottom-sheet picker.
- **Validation on submit** — inline errors + a shake animation; the button is
  always tappable (never disabled).
- **Step 2** — animated heart that scales in and beats, a count-up percentage,
  the personalized message, and **Share** (native share sheet) + **Try Again**.
- **Valentine theme** — pastel pink/purple gradient, bold-red soft bubble
  buttons with a glossy highlight and springy press, light haptics.

## Offline & privacy

The calculation runs entirely on-device (`src/calc.js`) — no network call, no
data leaves the phone, nothing is stored. To instead route through the shared
backend, `POST` to `/api/calculate` (see the root [`README.md`](../README.md)).

## Notes

- Gender is presented as a bottom sheet (the spec's "rounded sheet on mobile")
  rather than an OS dropdown — more native and accessible on phones.
- Dependency versions are pinned for Expo SDK 51. If you bump the SDK, run
  `npx expo install --fix` to realign native module versions.
