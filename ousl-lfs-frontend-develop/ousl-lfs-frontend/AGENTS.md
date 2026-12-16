<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## OUSL Lost & Found Frontend — Repository Conventions (Group 34)

- **Branching Strategy (Git Flow):**
  - `main`: Protected production branch (releases merged from `develop` only).
  - `develop`: Default integration branch.
  - Feature branches: `feat/<scope>`, `fix/<scope>`, `chore/<scope>` branched from `develop`.
- **Design System ("OUSL Navy"):**
  - Primary institutional accent: `#0b3b6e` (hover `#082b52`).
  - High-contrast slate surfaces (`#F8FAFC` / `#FFFFFF`) with crisp `1px` borders; avoid neon gradients or AI-glow effects.
- **Code Quality:**
  - Keep strict TypeScript types under `src/types/` and API wrappers under `src/services/`.