---
name: project_context
description: Deep project context for the FinPulse Global application. Use this skill to understand the architecture, technologies, and styling rules of the project.
---

# Project Context: FinPulse Global

This document serves as the master context for the "FinPulse Global" project. Whenever working on this codebase, adhere strictly to the guidelines and architecture described below.

## 1. Project Overview
**FinPulse Global** is an AI-powered terminal for global financial markets. It provides real-time news aggregation, API-based deep ticker scanning (e.g., Apple -> AAPL), smart AI summaries, and AI-generated podcast audio features.

## 2. Architecture & Tech Stack

### 2.1 Backend (`/backend`)
*   **Core:** Node.js, Express, TypeScript (`tsx` for dev, `tsc` for build).
*   **AI Integration:** `@google/genai` (Google Gemini) for generating summaries.
*   **Data Aggregation:** `cheerio`, `rss-parser`, `playwright` for scraping and RSS parsing.
*   **Infrastructure:** `dotevn`, `cors`, `node-cache` (caching), `express-rate-limit` (security).
*   **Key Routes:**
    *   `/api/news` - Fetch global news.
    *   `/api/news/ticker/:symbol` - Deep intelligence news fetching per symbol.
    *   `/api/summary` - Generate AI summaries from news articles.
    *   `/api/podcast` - Generate audio scripts/podcasts from summaries.

### 2.2 Frontend (`/frontend`)
*   **Core:** React 19, TypeScript, Vite.
*   **State & Fetching:** `@tanstack/react-query` (server state), `zustand` (client state).
*   **Authentication:** Firebase Auth (`signInWithPopup` via GoogleAuthProvider).
*   **Styling:** Tailwind CSS v4, `clsx`, `tailwind-merge`.
*   **UI Components & Animation:** `framer-motion` (animations), `lucide-react` (icons), `lightweight-charts`.
*   **Routing:** `react-router-dom`.

## 3. Design System & Aesthetics
*   **Dynamic Theme:** Supports 'dark' and 'light' themes via state.
*   **Color Palette (Dark Mode preferred):** Uses rich, premium gradients:
    *   Primary Gradients: `from-teal-400 to-emerald-500`
    *   Backgrounds: Deep slates (`slate-900`, `slate-800`), frosted glass effects (`backdrop-blur-xl`, `bg-slate-900/50`).
*   **Vibe:** Premium financial terminal ("Glassmorphism", neon accents, dynamic hover states). DO NOT USE basic colors. Everything must feel highly polished.

## 4. Development Rules
1.  **TypeScript Only:** Write strict TypeScript. No `any` unless absolutely unavoidable. Use Zod if validation is needed.
2.  **English Codebase:** All code, variables, commit messages, and comments in the project source files MUST be in English.
3.  **Modern React:** Use functional components and hooks. Prioritize `framer-motion` for smooth UI transitions (like `AnimatePresence`).
4.  **No Direct State Mutations:** Use Zustand patterns properly.

## 5. Entry Points
*   **Backend:** `backend/index.ts` (Listens on port 8080)
*   **Frontend:** `frontend/src/main.tsx` & `frontend/src/App.tsx`
