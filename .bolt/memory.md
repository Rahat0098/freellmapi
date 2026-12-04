# Project memory

## Product intent & audience

- Bolt-style AI Coding Workspace (Chat, multi-file Code Editor, Live Preview) built **inside FreeLLMAPI's existing React+Vite dashboard client**; FreeLLM API (self-hosted Node/TS gateway, Express 5 monorepo, ~107 free-tier providers) remains the unmodified backend over HTTP.
- Audience: single user (gateway is strictly single-user; no multi-tenancy). Existing API management (keys, profiles, fallback, analytics) reused as-is.
- **Environment blocker resolved**: prior turns spent on fixing "Can't reach the server" in Bolt Preview — backend now runs on dedicated port 3001 (frontend proxies API to it), and launcher auto-applies pending DB migrations (all 59 clean) so fresh environments don't crash on boot. Build passes; health checks (`/api/ping`, `/livez`) healthy.

## Brand personality & voice

- Not yet established; workspace UI inherits the dashboard's existing design language.

## Visual design & UX direction

- Workspace page: full-bleed three-pane layout (chat, editor, preview), matching Playground's viewport-owning pattern via `FULL_BLEED_ROUTES` in `client/src/App.tsx`.
- Live preview reuses Playground artifact pattern: sandboxed resizable iframe (code/preview tabs), srcdoc-stitched from virtual file map, never `allow-same-origin`, reload-on-change.
- Editor: syntax highlighting via `CodeBlock`/highlight lib with editable textarea overlay; file tree with add/rename/delete.
- Nav strings must go through i18n (`client/src/i18n/locales/en.json`); repo has an i18n check script that flags missing keys.

## Decisions, constraints & rationale

- Integration plan: one lazy import + `/workspace` route + nav item in `client/src/App.tsx`; no server API changes needed.
- Root build command copies client bundle into root `dist/` while preserving `client/dist/` used by server/Docker deploy; build script quoting fixed earlier.
- No `.bolt/config.json`; none created.
- Reuse map (inspected, exact paths):
  - Streaming: `client/src/lib/playground-stream.ts` (`readChatStream`) parses SSE from `/v1/chat/completions`.
  - Persistence: `client/src/lib/playground-conversations.ts` — conversation CRUD on gateway's SQLite-backed conversations API; workspace file map persists alongside the conversation (no Supabase).
  - Preview primitives: `client/src/lib/artifacts.ts` + `client/src/components/playground/artifact-panel.tsx`.
  - Planned workspace files: `pages/WorkspacePage.tsx`, `components/workspace/{workspace-context,file-tree,code-editor,preview-pane}`, `lib/workspace-project.ts` (pure logic: parse fenced blocks with filenames into file map; resolve preview srcdoc).
- Chat will send workspace file map as context (system prefix listing files + active file) and `x-freellm-task-type: code` so the bandit router biases to code-capable models.
- Model routing/fallback/API management reused unchanged on `/v1/chat/completions`; admin endpoints `/api/conversations`, `/api/models` cover everything.
- Server facts (context): SSE streaming + tool calling with rescue layer; fallback up to 20 attempts/45s with key/model benching; SQLite (WAL) in `server/data/`, AES-256-GCM provider keys; single-user scrypt auth with sessions/OIDC; Docker deploy (port 3001), server+SPA one unit; 59 DB migrations, launcher runs them on startup.

## Open questions & assumptions

- Three-pane layout not explicitly approved by user; workspace feature itself **not yet built** — user was told "say the word and I'll start".
- Build order assumed: (1) file tree/editor over virtual map, (2) preview pane, (3) chat wired to `readChatStream` with edit-application, (4) route/nav/i18n + build/test.
- Next turn likely: begin workspace implementation, starting with the file tree/editor.
- Multi-user/auth story for the workspace itself still undesigned (gateway is single-user).