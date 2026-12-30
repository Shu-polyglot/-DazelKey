# WORLD FEST

A 3D board game on a tiny planet. Roll, hop around the world, collect a stamp from Paris, Cairo, Tokyo, Sydney, Rio and New York City, then be first back at START.

Live: https://gurutto-world.vercel.app

- Three.js + TypeScript + Vite. All models are built in code; there are no third-party art assets.
- `src/core` rules only (no rendering), seeded and testable
- `src/session` who sends moves. `local.ts` runs people and CPU on one device; an online version can implement the same interface
- `src/view` planet, board, landmarks, travelers, die, camera
- `src/ui` title, HUD, messages

```bash
npm ci
npm run dev
npm test
npm run build
```

Font: Grandstander (SIL Open Font License). Land shapes: world-atlas / Natural Earth.
