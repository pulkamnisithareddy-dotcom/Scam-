# SurakshaNetra AI Agent — Scam & Phishing Detection Assistant

**Team:** Team Nova

SurakshaNetra is an agentic cybersecurity assistant built with **React**, **Express (TypeScript)**, **SQLite**, **Google Gemini (`@google/genai`)**, and the **official Model Context Protocol SDK (`@modelcontextprotocol/sdk`)**.

## Architecture

- **Frontend (`src/`)**: Responsive dark-navy React + Tailwind CSS workspace with English & Telugu support, dashboards, SMS/Email/URL/Screenshot+QR scanners, explainable risk analysis reports, history with CSV export, AI security assistant chat, cybersecurity awareness quiz, and live Admin/MCP console.
- **Backend (`server.ts`, `backend/`)**: Express server with salted `scrypt` password hashing, in-memory Bearer session tokens, parameterized SQLite persistence (`node:sqlite`), PII masking, prompt-injection isolation, and strict SSRF-safe URL validation.
- **Real MCP Servers & Client (`backend/mcp/`)**:
  - `content-analysis-server`: `message_analysis_tool`, `phishing_keyword_tool`
  - `url-intelligence-server`: `url_reputation_tool`, `domain_analysis_tool`
  - `risk-data-server`: `risk_assessment_tool`, `safety_recommendation_tool`, `scan_history_tool`, `save_scan_tool`
  - `clientManager.ts`: Connects all 3 MCP servers over `InMemoryTransport`, discovers tools dynamically via `tools/list`, invokes tools via `tools/call` with timeouts and schema validation, logs execution metadata to `tool_execution_logs`, and supports live disconnect/reconnect fault-tolerance testing.
- **Gemini AI Agent (`backend/agent/geminiAgent.ts`)**: Uses the `@google/genai` Interactions API server-side (`store: false`) with function calling wired dynamically to the discovered MCP tools, plus multimodal screenshot OCR and multi-turn security chat.

## Environment Variables

Copy `.env.example` to `.env` or set values in your runtime Secrets panel:

- `GEMINI_API_KEY`: Enables Gemini tool-calling synthesis, OCR, and AI assistant chat.
- `GOOGLE_SAFE_BROWSING_API_KEY` or `VIRUSTOTAL_API_KEY` *(optional)*: Enables external URL reputation lookups without visiting target links. When unset, reputation checks explicitly return **Unverified / Unavailable** rather than assuming safety.
- `SESSION_SECRET` *(optional)*: Secret for signing session tokens (falls back to random in-memory bytes).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` *(optional)*: Pre-configures the admin account. When unset, use the one-time **First-run Admin Setup** form on the sign-in screen.
- `DATABASE_PATH` *(optional)*: Path to the SQLite database file (defaults to `./data/surakshanetra.sqlite`).

## Commands

```bash
npm install
npm test        # Run automated security, SSRF, PII masking, DB, and MCP tests
npm run lint    # Type-check with TypeScript
npm run build   # Build frontend and backend bundle
npm start       # Run production server on port 3000
```

## Important Safety Note

Automated risk assessments support human judgment and never guarantee that a message, email, QR code, or link is safe. SurakshaNetra never opens or fetches suspicious destinations, never asks users for OTPs or passwords, and masks personal information before storing scans.
