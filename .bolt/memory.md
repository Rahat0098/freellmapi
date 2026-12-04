# Project memory

## Product intent & audience

- Goal: build a Bolt-style AI Coding Workspace (Chat, Code Editor, API Management, Live Preview) using FreeLLMAPI as the backend.
- FreeLLMAPI: self-hosted Node.js/TypeScript AI gateway (Express 5 monorepo: `server/`, React+Vite `client/`, CLI, Electron shell) pooling ~107 free-tier providers (Groq, Cerebras, NVIDIA, Mistral, OpenRouter, Cloudflare, Google, aggregators, search/voice/image specialists) behind one unified API key (`freellmapi-…`).
- Audience: single user (gateway is strictly single-user; no multi-tenancy).

## Brand personality & voice

- Not yet established; workspace UI design language TBD.

## Visual design & UX direction

- Workspace app planned as a Vite frontend; integration shape not yet chosen: standalone frontend vs. merging pages into FreeLLMAPI's existing Vite client (one container serves both).
- FreeLLMAPI's existing dashboard covers key CRUD, budgets, health, analytics, fallback chains, playground — candidate for reuse/embedding.

## Decisions, constraints & rationale

- Keep FreeLLMAPI unmodified as backend; workspace talks to it over HTTP (recommended architecture).
- Primary AI surface: `POST /v1/chat/completions` (OpenAI-compatible, SSE streaming, tool calling with rescue layer); also available: `/v1/messages` (Anthropic emulation), `/v1beta/*` (Gemini), `/v1/responses`, embeddings, Ollama emulation (`/api/*`), `/mcp`.
- Routing: contextual bandit scores (platform, model, key) by reliability × speed × intelligence; task types (`code` vs `chat`) auto-detected or via `x-freellm-task-type`; sticky sessions via `x-session-id` (30 min); profiles/presets (balanced/fastest/smartest/custom, `auto:fast`/`auto:smart`).
- Fallback: up to 20 attempts in 45s, blame-scoped key/model/platform benching, cooldown ladders, circuit breaking, honest exhaustion statuses (502/413/429 with `Retry-After`).
- Admin API (`/api/*`, session-auth): keys, models, profiles, fallback, analytics, logs, settings, conversations, cache, health, backups, etc.
- Storage: SQLite (better-sqlite3, WAL) in `server/data/`; AES-256-GCM-encrypted provider keys; provider keys never exposed unmasked without password re-auth.
- Auth planes: unified proxy key for inference; single-user email+password (scrypt) with bearer sessions, setup-code flow, login throttling, optional OIDC SSO, step-up re-auth for sensitive actions.
- Deployment: Docker image (port 3001, named volume, healthcheck), Watchtower self-update, Electron packaging. Server + dashboard are one deployable unit; SPA served with fallback.
- Constraints: single-user only — workspace user accounts must be built in front; production requires `ENCRYPTION_KEY` env (or 0600 keyfile); model catalog sourced from hosted catalog-sync service.

## Open questions & assumptions

- Integration shape unresolved: standalone workspace frontend (with only unified key as secret) vs. merged into FreeLLMAPI's Vite client (one container).
- API Management UX: embed existing dashboard vs. build custom screens on `/api/keys|models|profiles|analytics|settings`.
- Conversation persistence choice: Supabase vs. FreeLLMAPI's own `conversations` API.
- Multi-user/auth story for the workspace itself (since gateway is single-user) not yet designed.
- Assumed next step: chat UI wired to `/v1/chat/completions` with streaming.