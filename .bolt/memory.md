# Project memory

## Product intent & audience

- Bolt-style AI Coding Workspace (Chat, multi-file Code Editor, Live Preview) built **inside FreeLLMAPI's existing React+Vite dashboard client**; FreeLLMAPI (self-hosted Node/TS gateway, Express 5 monorepo, ~107 free-tier providers) remains the unmodified backend over HTTP.
- Audience: single user (gateway is strictly single-user; no multi-tenancy). Existing API management (keys, profiles, fallback, analytics) is reused as-is.

## Brand personality & voice

- Not yet established; workspace UI inherits the dashboard's existing design language.

## Visual design & UX direction

- Workspace page: full-bleed three-pane layout (chat pane, editor pane, preview pane), matching Playground's viewport-owning pattern via `FULL_BLEED_ROUTES` in `client/src/App.tsx`.
- Live preview reuses the Playground artifact pattern: sandboxed resizable iframe (code/preview tabs), srcdoc-stitched from the virtual file map, never `allow-same-origin`, reload-on-change.
- Editor: syntax highlighting via existing `CodeBlock`/highlight lib with editable textarea overlay; file tree with add/rename/delete.
- Nav strings must go through i18n (`client/src/i18n/locales/en.json`); repo has an i18n check script that flags missing keys.

## Decisions, constraints & rationale

- Integration resolved: new `WorkspacePage` added as one lazy import + `/workspace` route + nav item in `client/src/App.tsx`; no server changes needed.
- Reuse map (inspected, exact paths):
  - Streaming: `client/src/lib/playground-stream.ts` (`readChatStream`) parses SSE from `/v1/chat/completions`.
  - Persistence: `client/src/lib/playground-conversations.ts` — conversation CRUD on the gateway's own SQLite-backed conversations API; workspace file map persists alongside the conversation (no Supabase).
  - Preview primitives: `client/src/lib/artifacts.ts` + `client/src/components/playground/artifact-panel.tsx`.
  - New files planned: `pages/WorkspacePage.tsx`, `components/workspace/{workspace-context,file-tree,code-editor,preview-pane}`, `lib/workspace-project.ts` (pure logic: parse fenced blocks with filenames into file map; resolve preview srcdoc).
- Chat sends workspace file map as context (system prefix listing files + active file) and `x-freellm-task-type: code` so the bandit router biases to code-capable models.
- Model routing/fallback/API management reused unchanged: profiles/aliases (`auto:smart`, chains) on the same `/v1/chat/completions` surface; admin endpoints `/api/conversations`, `/api/models` cover everything.
- Server facts (context): SSE streaming + tool calling with rescue layer; fallback up to 20 attempts/45s with key/model benching and honest exhaustion statuses; SQLite (WAL) in `server/data/`, AES-256-GCM provider keys; single-user scrypt auth with sessions/OIDC; Docker deploy (port 3001), server+SPA one unit.
- User explicitly said "do not modify any files yet" — plan-only phase; no code written.

## Open questions & assumptions

- Pane layout confirmed? Assistant proposed three-pane; user hasn't approved layout or build start.
- Build order assumed: (1) file tree/editor over virtual map, (2) preview pane, (3) chat wired to `readChatStream` with edit-application, (4) route/nav/i18n + build/test.
- Multi-user/auth story for the workspace itself still undesigned (gateway is single-user).
- Prior open question on conversation persistence resolved in favor of FreeLLMAPI's conversations API.