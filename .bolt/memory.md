# Project memory

## Product intent & audience

- Bolt-style AI Coding Workspace (Chat, multi-file Code Editor, Live Preview) built **inside FreeLLMAPI's existing React+Vite dashboard client**; FreeLLM API (self-hosted Node/TS gateway, Express 5 monorepo, ~107 free-tier providers) remains the unmodified backend over HTTP.
- Audience: single user (gateway is strictly single-user; no multi-tenancy). Existing API management (keys, profiles, fallback, analytics) reused as-is.
- Local environment healthy: backend on port 3001 (frontend proxies API in dev), launcher auto-applies DB migrations (59 clean), health checks `/api/ping`, `/livez` pass.

## Brand personality & voice

- Not yet established; workspace UI inherits the dashboard's existing design language.

## Visual design & UX direction

- Workspace page: full-bleed three-pane layout (chat, editor, preview), matching Playground's viewport-owning pattern via `FULL_BLEED_ROUTES` in `client/src/App.tsx`.
- Live preview reuses Playground artifact pattern: sandboxed resizable iframe (code/preview tabs), srcdoc-stitched from virtual file map, never `allow-same-origin`, reload-on-change.
- Editor: syntax highlighting via `CodeBlock`/highlight lib with editable textarea overlay; file tree with add/rename/delete.
- Nav strings must go through i18n (`client/src/i18n/locales/en.json`); repo has an i18n check script that flags missing keys.

## Decisions, constraints & rationale

- **Production deployment root cause (verified live)**: the published Bolt host serves static files only — Express/SQLite never start there. `/api/ping`, `/livez`, `/api/auth/status` return Bolt hosting's 404 page; diagnostics show no server crash because no server runs. Vite proxy exists only in local dev. No safe source-only fix preserves SQLite + backend features; deliberately **no misleading code patch applied**.
- Required fix path: deploy existing Docker/Express app on a Node-capable host → point published frontend to that backend URL → allow published domain in `DASHBOARD_ORIGINS`. SQLite and all features preserved.
- Integration plan (workspace): one lazy import + `/workspace` route + nav item in `client/src/App.tsx`; no server API changes.
- Root build command copies client bundle into root `dist/` while preserving `client/dist/` used by server/Docker deploy; build script quoting fixed earlier.
- No `.bolt/config.json`; none created.
- Reuse map (inspected, exact paths):
  - Streaming: `client/src/lib/playground-stream.ts` (`readChatStream`) parses SSE from `/v1/chat/completions`.
  - Persistence: `client/src/lib/playground-conversations.ts` — conversation CRUD on gateway's SQLite-backed conversations API; workspace file map persists alongside the conversation (no Supabase).
  - Preview primitives: `client/src/lib/artifacts.ts` + `client/src/components/playground/artifact-panel.tsx`.
  - Planned workspace files: `pages/WorkspacePage.tsx`, `components/workspace/{workspace-context,file-tree,code-editor,preview-pane}`, `lib/workspace-project.ts` (parse fenced blocks with filenames into file map; resolve preview srcdoc).
- Chat will send workspace file map as context and `x-freellm-task-type: code` so the bandit router biases to code-capable models.
- Server facts (context): SSE streaming + tool calling with rescue layer; fallback up to 20 attempts/45s with key/model benching; SQLite (WAL) in `server/data/`, AES-256-GCM provider keys; single-user scrypt auth with sessions/OIDC; Docker deploy (port 3001), server+SPA one unit.

## Open questions & assumptions

- Production frontend still points at the static Bolt host; needs a backend URL config and Node-capable hosting before published preview works.
- Three-pane layout not explicitly approved by user; workspace feature itself **not yet built** — user was told "say the word and I'll start".
- Build order assumed: (1) file tree/editor over virtual map, (2) preview pane, (3) chat wired to `readChatStream` with edit-application, (4) route/nav/i18n + build/test.
- Multi-user/auth story for the workspace itself still undesigned (gateway is single-user).