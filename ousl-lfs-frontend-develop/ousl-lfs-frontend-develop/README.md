# OUSL Lost & Found System — Frontend

Web-based Lost & Found management portal for The Open University of Sri Lanka (OUSL), built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**.

## Project Structure
- `src/app/page.tsx` — Public Home & Item Discovery (`FR10`, `FR12`)
- `src/app/(auth)/` — Login, Registration & Password Recovery (`FR1–FR3`)
- `src/app/(portal)/` — Dashboard, Lost/Found Reporting, Claims, Matches & Notification Preferences (`FR4–FR15`, `FR20–FR22`)
- `src/app/admin/` — Inventory Management, Claim Review, Bulk Communications & Reporting (`FR16–FR19`)
- `src/services/` — API client and domain service wrappers
- `src/types/` — Shared TypeScript interfaces