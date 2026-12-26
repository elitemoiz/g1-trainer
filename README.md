# G1 Drive Ontario — Offline Practice Trainer PWA

An ad-free, offline-first **Ontario G1 Practice Trainer** Progressive Web App grounded strictly in the current **Official Ontario MTO Driver's Handbook** and **DriveTest** exam standards.

**Live App:** https://elitemoiz.github.io/g1-trainer/

## Key Features
- **Authentic DriveTest G1 Mock Exam:** Untimed 40-question simulator split cleanly into **20 Road Signs + 20 Rules of the Road**, grading each section independently against the **80% (16/20)** pass threshold with shuffled answer choices, zero duplicate signs per exam, and full plain-English explanations at the end.
- **Smart Challenge Bank:** Automatically captures every missed or bookmarked question and tracks streaks (2 consecutive correct answers graduate a weak spot out).
- **Category Practice:** Six focused study categories with instant explanations and desktop keyboard shortcuts (`1`–`4` answer, `Enter` next, `B` bookmark).
- **Local Vector SVG Ontario Road Signs:** Every road sign is rendered crisp in local React SVG (Regulatory, Warning, Unique Shapes, Temporary Construction, Information & Direction) — zero external image hotlinks and zero blurry bitmaps.
- **Road Sign Flashcards & Testable Numbers Sheet:** Interactive 3D flip/swipe sign flashcards with a Shapes & Colours Decoder, plus a searchable cheat sheet covering current Ontario rules including the **$5,000** collision reporting threshold (effective Jan 1, 2025), permanent **110 km/h** highways & **150 km/h** stunt driving rules, **7 / 14 / 30-day** warn-range & novice zero-tolerance roadside suspensions with 10-year look-back (effective Jan 1, 2026), post-conviction ignition interlock / **"P"** condition updates (effective July 1, 2026), and Ontario's expanded **Move Over** law for stopped amber work vehicles (effective Jan 1, 2027).
- **100% Offline PWA + Portable Backups:** Pre-cached via Workbox with bundled variable fonts, one-tap JSON backup/restore, and copy-paste Sync Codes for transferring progress between PC and Android without accounts.

## Local Development
```bash
npm install
npm run dev
```

## Verification
```bash
npm run typecheck
npm test
npm run build
```
