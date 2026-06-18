# HDB Super Librarian — Application Specification

**Product:** Super Librarian — HDB InfoWEB AI Chat Assistant  
**Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4  
**Last updated:** 2026-06-18

---

## Table of Contents

1. [UI/UX Design Philosophy](#1-uxui-design-philosophy)
2. [Color Scheme Specification](#2-color-scheme-specification)
3. [Typography Specification](#3-typography-specification)
4. [Component Architecture](#4-component-architecture)
5. [Current Auth & Session Implementation](#5-current-auth--session-implementation)
6. [Database Migration Specification](#6-database-migration-specification)
7. [API Route Specification](#7-api-route-specification)
8. [Environment Variables Reference](#8-environment-variables-reference)

---

## 1. UI/UX Design Philosophy

### 1.1 Core Pillars

**Enterprise-Grade Minimalism**  
The interface bridges a friendly conversational agent with a heavy-duty desktop-class data tool. Every element earns its place; nothing decorative without function.

**Brand-Driven Trust**  
Meticulous adherence to HDB corporate identity builds institutional credibility. Users recognize the Singapore Government design language immediately.

**Progressive Disclosure**  
Complexity is revealed on demand. Contextual toolbars, collapsible sidebar, and graduated interactions prevent cognitive overload.

**Desktop-Class Ergonomics**  
Unlike standard web chatbots that treat messages as static text, this app treats the chat feed as an interactive workspace — drag-to-resize previews, zoom controls, fullscreen breakouts, and inline export tools.

**Defensive UX (Resilience)**  
No "White Screen of Death." React Error Boundaries contain rendering failures to individual bubbles. iframe sandboxing contains untrusted AI-generated HTML. The UI degrades gracefully at every failure point.

### 1.2 Layout Principles

- **Sidebar width:** 260px fixed, collapsible to 0 (toggle button always in header)
- **Chat content max-width:** 900px, `margin: 0 auto`, 24px horizontal padding applied on outer wrapper (mirrors input box exactly)
- **Header height:** 52px fixed
- **Input box:** Sticky bottom, max-width 900px, same horizontal bounds as message content
- **Touch targets:** Minimum 44×44px for all interactive elements (Fitts's Law)
- **Message gutter:** User bubbles max-width 70%; assistant bubbles full-width with 30px avatar gutter

### 1.3 Micro-Interaction Patterns

| Element | Interaction |
|---|---|
| Sidebar chat rows | `background` transition 0.1s on hover |
| Send / action buttons | `background` transition 0.15s; hover darkens by one shade |
| Input box wrapper | Focus ring: `0 0 0 3px rgba(219,0,0,0.08)` + border → HDB red |
| Suggested question cards | `box-shadow` lift + border-color → HDB red on hover |
| Chrome bar buttons | `background` + `color` transition 0.12s |
| Message bubbles | `fadeInUp` 0.2s ease-out on entry (`message-enter` class) |
| Typing indicator | Three-dot stagger pulse, 1.4s cycle, 0.2s delay offsets |

### 1.4 Accessibility Notes

- All icon-only buttons carry `title` attributes for tooltip and screen-reader context
- Color is never the sole differentiator (states also use icons and text labels)
- Error states use `role="alert"` on the login form
- Keyboard: `Enter` sends message; `Shift+Enter` inserts newline; `Escape` closes fullscreen previewer and edit modals

---

## 2. Color Scheme Specification

### 2.1 Primary Palette

| Token | Hex | Usage |
|---|---|---|
| `--color-hdb-red` | `#DB0000` | Primary brand, send button, active sidebar item, user bubble background, error accents |
| `--color-hdb-red-dark` | `#A80000` | Hover state for red buttons |
| `--color-hdb-red-light` | `#FF3333` | Reserved for future use |
| `--color-hdb-teal` | `#0A676D` | Interactive links, inline code text, warning link, teal accent |
| `--color-hdb-teal-dark` | `#085459` | Hover state for teal elements |

### 2.2 Neutral Palette

| Token | Hex | Usage |
|---|---|---|
| `--color-hdb-text` | `#212529` | Body text, headings, labels (matches hdb.gov.sg computed color) |
| `--color-hdb-text-muted` | `#6C757D` | Secondary text, timestamps, captions, placeholders |
| `--color-hdb-gray` | `#535353` | Legacy reference (use `#212529` for new code) |
| `--color-hdb-light-gray` | `#F4F4F4` | Sidebar background |
| `--color-hdb-border` | `#DDDDDD` | Card borders, dividers |
| `--color-hdb-yellow` | `#FCD116` | Reserved — Singapore Government masthead yellow |

### 2.3 Semantic Colors

| Purpose | Value | Notes |
|---|---|---|
| Page background | `#FFFFFF` | |
| Input box resting bg | `#F7F7F7` | Shifts to `#FFFFFF` on focus |
| Input box border resting | `#E4E4E4` | Shifts to `#DB0000` on focus |
| Sidebar bg | `#F4F4F4` | |
| Sidebar footer bg | `#ECECEC` | |
| Active sidebar item | `#FFFFFF` + `box-shadow: 0 1px 3px rgba(0,0,0,0.07)` | Text: `#DB0000` |
| Code block bg | `#1E1E1E` | VS Code Dark+ theme |
| Code block label bar | `#2D2D2D` | |
| Inline code bg | `#F1F3F5` | Text: `#0A676D` |
| Blockquote border | `#DB0000` (3px left) | Text: `#6C757D` |
| Table header bg | `#F8F9FA` | |
| Table border | `#DEE2E6` | |
| Mark / highlighter | `#FFF176` background | Used by `<mark>` tags in AI responses |
| HTML Preview chrome | `#F0F0F0` | MacOS-style chrome bar |
| Error background | `#FFF9F9` | |
| Error border | `#F5C0C0` / top `#DB0000` | |

### 2.4 Header

| Element | Value |
|---|---|
| Header background | `#DB0000` |
| Logo pill background | `#FFFFFF` |
| Text on header | `#FFFFFF` |
| Sub-text on header | `rgba(255,255,255,0.7)` |
| Button bg on header | `rgba(255,255,255,0.12)` → `rgba(255,255,255,0.22)` on hover |
| Button border on header | `rgba(255,255,255,0.3)` |

---

## 3. Typography Specification

### 3.1 Font Family

**Primary:** Hanken Grotesk (Google Fonts)  
Matches the exact computed font-family of `hdb.gov.sg`. Loaded via `next/font/google` with zero layout shift.

```ts
// src/app/layout.tsx
import { Hanken_Grotesk } from "next/font/google";
const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-hanken-grotesk",
});
```

**Fallback chain:** `"Hanken Grotesk", ui-sans-serif, system-ui, sans-serif`  
**Code blocks:** `monospace` (system monospace stack)

### 3.2 Type Scale

| Element | Size | Weight | Color |
|---|---|---|---|
| App name in header | 13px | 700 | `#FFFFFF` |
| Sub-brand in header | 10px | 400 | `rgba(255,255,255,0.7)` |
| H1 (in markdown) | 20px | 700 | `#212529` |
| H2 (in markdown) | 17px | 700 | `#212529` |
| H3 (in markdown) | 15px | 600 | `#212529` |
| Body / message text | 15px | 400 | `#212529` |
| Line height (body) | 1.65 | — | — |
| Sidebar chat title | 13.5px | 400/600 | `#212529` / `#DB0000` active |
| Section labels | 10px | 600 | `#AAAAAA` (uppercase, `0.08em` tracking) |
| Inline code | 13px | 400 | `#0A676D` |
| Code block | 13px | 400 | `#D4D4D4` |
| Caption / muted | 12–13px | 400 | `#6C757D` |
| Button text | 12–15px | 600 | varies |

---

## 4. Component Architecture

### 4.1 Component Tree

```
app/
├── layout.tsx              — Root layout, font loading, globals
├── page.tsx                — Login page (redirects if authed)
└── chat/
    └── page.tsx            — Protected chat page (server component, verifies cookie)

components/
├── ChatInterface.tsx        — Main shell: header, sidebar, message list orchestration
├── ChatInputBox.tsx         — ISOLATED input component (own state — prevents message list re-renders on keypress)
├── ChatErrorBoundary.tsx    — React class Error Boundary wrapping the message list
├── MessageBubble.tsx        — Renders user/assistant messages; drives markdown pipeline
├── MessageActions.tsx       — Thumbs up/down, copy, regenerate, edit, feedback actions
├── HtmlPreview.tsx          — sandboxed iframe HTML renderer; zoom, resize, fullscreen, PNG/Excel export
├── MermaidChart.tsx         — Mermaid diagram via CDN iframe (mermaid@10)
├── FollowUpQuestions.tsx    — AI-generated follow-up question chips
├── FeedbackModal.tsx        — Free-text feedback overlay
├── TypingIndicator.tsx      — Animated three-dot thinking indicator
└── LoginForm.tsx            — HDB-branded login card

lib/
├── auth.ts                  — JWT sign/verify (jose library)
├── feedback.ts              — localStorage feedback persistence
└── api.ts                   — Typed fetch wrapper for OpenAI-format backend
```

### 4.2 State Isolation Pattern

`ChatInputBox` deliberately owns its own `input` state via `useState`. It exposes imperative methods via `forwardRef` + `useImperativeHandle`:

```ts
interface ChatInputBoxHandle {
  setValue: (text: string) => void;   // used by suggested questions
  focus: () => void;                  // used after send / new chat
}
```

This prevents the entire message list (with markdown, code blocks, iframes) from re-rendering on every keystroke.

### 4.3 Markdown Rendering Pipeline

```
AI response text
  → ReactMarkdown v10
  → remarkGfm (tables, strikethrough, task lists)
  → rehypeRaw (allows inline HTML: <mark>, <span style>, etc.)
  → Custom components:
      code[language=html]    → HtmlPreview (sandboxed iframe)
      code[language=mermaid] → MermaidChart (CDN iframe)
      code[language=*]       → Styled code block with language label
      a                      → Teal links, target="_blank"
      table/th/td            → Bordered table with header bg
```

### 4.4 HTML Preview Architecture

| Feature | Mechanism |
|---|---|
| Rendering | `<iframe srcdoc>` with `sandbox="allow-scripts"` |
| Height auto-size | `postMessage` from iframe → parent sets height |
| Zoom | `postMessage` → iframe applies `document.documentElement.style.zoom` |
| Drag resize | `mousedown` on handle div, updates `manualHeight` state |
| Fullscreen | `position: fixed; inset: 0; z-index: 9999` overlay |
| PNG download | Hidden non-sandboxed iframe (same-origin) + `html2canvas` in parent |
| Excel download | Same hidden iframe + SheetJS `XLSX.utils.table_to_sheet()` per `<table>` |
| Excel visibility | Only rendered when `/<table[\s>]/i.test(html)` |

---

## 5. Current Auth & Session Implementation

### 5.1 Overview

Auth is currently **stateless JWT in an httpOnly cookie** — no database required.

```
User submits credentials
  → POST /api/auth
  → Server compares against AUTH_USERNAME / AUTH_PASSWORD env vars
  → On match: jose.SignJWT({ username }) → httpOnly cookie "hdb_session"
  → Client redirects to /chat
  → Each protected request: middleware / server component verifies cookie
```

### 5.2 JWT Cookie

| Property | Value |
|---|---|
| Cookie name | `hdb_session` |
| Algorithm | `HS256` |
| Expiry | 8 hours |
| Flags | `httpOnly`, `secure` (production), `sameSite: lax` |
| Signing secret | `AUTH_SECRET` env var (min 32 chars) |

### 5.3 Chat History

Chat history is **ephemeral React state** — stored in `useState<Conversation[]>` in `ChatInterface.tsx`. It is lost on page refresh. No persistence layer exists currently.

```ts
interface Conversation {
  id: string;           // random base-36 ID
  title: string;        // first 50 chars of first user message
  messages: Message[];
  followUps: string[];  // AI-generated follow-up questions
  ratings: Record<number, "up" | "down">;
  createdAt: Date;
}
```

### 5.4 Feedback Storage

Feedback (thumbs + free text) is persisted to **browser `localStorage`** under the key `hdb_feedback`. This is user-local and not shared across devices or sessions.

---

## 6. Database Migration Specification

This section defines the target architecture when transitioning from ephemeral state + env-var auth to a proper persistence layer.

### 6.1 Recommended Stack

| Layer | Choice | Rationale |
|---|---|---|
| Database | **PostgreSQL** (e.g. Supabase, Neon, or self-hosted) | JSONB for message arrays, mature ecosystem |
| ORM | **Prisma** | Type-safe schema + migrations, excellent Next.js integration |
| Session store | **Database-backed sessions** via `next-auth` v5 OR custom JWT + DB token table | Enables revocation, multi-device |
| Password hashing | **bcrypt** (via `bcryptjs`) | Industry standard, replaces plain env-var comparison |

### 6.2 Database Schema

```sql
-- Users table
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username    VARCHAR(100) UNIQUE NOT NULL,
  email       VARCHAR(255) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,   -- bcrypt hash, cost factor 12
  display_name VARCHAR(200),
  role        VARCHAR(50) NOT NULL DEFAULT 'user',  -- 'user' | 'admin'
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login  TIMESTAMPTZ
);

-- Sessions table (replaces stateless JWT cookie)
CREATE TABLE sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,  -- SHA-256 of the raw session token
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address  VARCHAR(45),
  user_agent  TEXT,
  revoked_at  TIMESTAMPTZ              -- NULL = active
);
CREATE INDEX idx_sessions_token ON sessions(token_hash);
CREATE INDEX idx_sessions_user  ON sessions(user_id);

-- Conversations table
CREATE TABLE conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(500) NOT NULL DEFAULT 'New chat',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  archived_at TIMESTAMPTZ            -- soft delete
);
CREATE INDEX idx_conversations_user ON conversations(user_id, created_at DESC);

-- Messages table
CREATE TABLE messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content         TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  token_count     INTEGER              -- optional, filled by backend
);
CREATE INDEX idx_messages_conv ON messages(conversation_id, created_at ASC);

-- Feedback table
CREATE TABLE feedback (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  message_id      UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  rating          VARCHAR(10) CHECK (rating IN ('up', 'down')),
  feedback_text   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, message_id)        -- one rating per user per message
);
```

### 6.3 Prisma Schema (Equivalent)

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id            String    @id @default(uuid())
  username      String    @unique
  email         String?   @unique
  passwordHash  String
  displayName   String?
  role          String    @default("user")
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  lastLogin     DateTime?

  sessions      Session[]
  conversations Conversation[]
  feedback      Feedback[]
}

model Session {
  id          String    @id @default(uuid())
  userId      String
  tokenHash   String    @unique
  expiresAt   DateTime
  createdAt   DateTime  @default(now())
  ipAddress   String?
  userAgent   String?
  revokedAt   DateTime?

  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Conversation {
  id          String    @id @default(uuid())
  userId      String
  title       String    @default("New chat")
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  archivedAt  DateTime?

  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages    Message[]
  feedback    Feedback[]
}

model Message {
  id              String    @id @default(uuid())
  conversationId  String
  role            String
  content         String
  createdAt       DateTime  @default(now())
  tokenCount      Int?

  conversation    Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  feedback        Feedback[]
}

model Feedback {
  id              String    @id @default(uuid())
  userId          String
  conversationId  String
  messageId       String
  rating          String?
  feedbackText    String?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  user            User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  conversation    Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  message         Message      @relation(fields: [messageId], references: [id], onDelete: Cascade)

  @@unique([userId, messageId])
}
```

### 6.4 Session Flow (Database-Backed)

```
Login:
  POST /api/auth
  → bcrypt.compare(password, user.passwordHash)
  → Generate cryptographically random token (crypto.randomBytes(32))
  → SHA-256(token) → store in sessions table
  → Set httpOnly cookie: raw token (never stored in DB)
  → Update users.last_login

Request verification (middleware):
  → Read cookie → SHA-256 → query sessions WHERE token_hash = ? AND expires_at > now() AND revoked_at IS NULL
  → If found: attach user to request context
  → If not found / expired: redirect to login

Logout:
  DELETE /api/auth
  → SHA-256(cookie token) → UPDATE sessions SET revoked_at = now()
  → Clear cookie
```

### 6.5 API Route Changes Required

| Route | Current | After migration |
|---|---|---|
| `POST /api/auth` | Compare env vars, issue JWT | `bcrypt.compare` → DB session |
| `DELETE /api/auth` | Clear cookie | Revoke DB session + clear cookie |
| `GET /api/auth/me` | *(new)* | Return current user profile |
| `POST /api/chat` | Verify JWT | Verify DB session, attach `userId` |
| `GET /api/conversations` | *(new)* | List user's conversations |
| `POST /api/conversations` | *(new)* | Create conversation, return `id` |
| `GET /api/conversations/:id/messages` | *(new)* | Load message history |
| `POST /api/conversations/:id/messages` | *(new)* | Persist message after streaming |
| `PATCH /api/conversations/:id` | *(new)* | Rename / archive conversation |
| `DELETE /api/conversations/:id` | *(new)* | Soft-delete conversation |
| `PUT /api/feedback/:messageId` | *(new, replaces localStorage)* | Upsert feedback row |

### 6.6 Frontend Changes Required

| Area | Current | After migration |
|---|---|---|
| `ChatInterface` initial state | Empty `Conversation[]` | `fetch("/api/conversations")` on mount |
| New chat | Local state push | `POST /api/conversations` → get DB id |
| Message send | Local state update | After streaming: `POST /api/conversations/:id/messages` |
| Feedback | `localStorage` | `PUT /api/feedback/:messageId` |
| Login redirect | Session cookie only | Cookie + `GET /api/auth/me` for profile |
| Sidebar list | Local conversations array | Server-paginated conversation list |

### 6.7 New Environment Variables (DB Migration)

```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/hdb_librarian

# Session (replaces JWT-only approach)
SESSION_SECRET=replace-with-64-char-hex-secret   # for HMAC if needed

# Password hashing
BCRYPT_ROUNDS=12                                  # cost factor (12 = ~300ms)

# Optional: connection pooling
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10
```

---

## 7. API Route Specification

### 7.1 Current Routes

#### `POST /api/auth`
Authenticates user and sets session cookie.

**Request body:**
```json
{ "username": "string", "password": "string" }
```
**Response (200):** `{ "success": true }`  
**Response (401):** `{ "error": "Invalid credentials" }`  
**Side effects:** Sets `hdb_session` httpOnly cookie (8h expiry)

#### `DELETE /api/auth`
Logs out current user.

**Response (200):** `{ "success": true }`  
**Side effects:** Clears `hdb_session` cookie

#### `POST /api/chat`
Proxies message to OpenAI-format backend, streams response via SSE.

**Request body:**
```json
{
  "messages": [
    { "role": "user" | "assistant", "content": "string" }
  ]
}
```
**Response:** `text/event-stream` — SSE chunks in OpenAI delta format  
**Auth:** Requires valid `hdb_session` cookie  
**Injected:** System message from `API_SYSTEM_PROMPT` env var

#### `POST /api/followups`
Generates suggested follow-up questions for a completed conversation turn.

**Request body:** `{ "messages": Message[] }`  
**Response (200):** `{ "questions": string[] }` (3 questions)

### 7.2 Streaming Response Format

The `/api/chat` route forwards OpenAI-compatible SSE chunks:

```
data: {"choices":[{"delta":{"content":"Hello"}}]}
data: {"choices":[{"delta":{"content":" world"}}]}
data: [DONE]
```

---

## 8. Environment Variables Reference

### 8.1 Current (No Database)

```bash
# Backend RAG API (OpenAI-compatible)
API_BASE_URL=http://localhost:8000/v1
API_KEY=your-api-key
API_MODEL=gpt-4o
API_MAX_TOKENS=4000
API_TEMPERATURE=0.7
API_SYSTEM_PROMPT=You are Super Librarian, an AI assistant for HDB InfoWEB...

# Authentication (single-user, env-var based)
AUTH_USERNAME=admin
AUTH_PASSWORD=changeme
AUTH_SECRET=replace-with-32-char-minimum-secret-key

# App
NEXT_PUBLIC_APP_TITLE=HDB Super Librarian
```

### 8.2 Future (With Database)

```bash
# All of the above, plus:

# Database
DATABASE_URL=postgresql://user:password@host:5432/hdb_librarian

# Session security
SESSION_SECRET=replace-with-64-char-hex-secret
BCRYPT_ROUNDS=12

# Optional: email (for password reset)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=noreply@example.com
SMTP_PASS=your-smtp-password
SMTP_FROM="HDB Super Librarian <noreply@example.com>"
```

---

## Appendix: Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Font | Hanken Grotesk | Exact match to hdb.gov.sg computed font |
| Primary color | `#DB0000` | HDB brand red |
| Teal accent | `#0A676D` | Extracted from hdb.gov.sg link color |
| Auth mechanism | httpOnly cookie + JWT (→ DB session) | No XSS exposure; upgrade path to revocable sessions |
| Streaming | SSE via ReadableStream | OpenAI-compatible format; low latency token delivery |
| HTML isolation | `<iframe srcdoc sandbox="allow-scripts">` | Null-origin sandbox blocks cookie/localStorage access from AI HTML |
| PNG capture | Parent-window html2canvas on non-sandboxed hidden iframe | Sandboxed iframes block `canvas.toDataURL()` via CORS |
| Input state isolation | `ChatInputBox` with own `useState` | Prevents full message-list re-render on every keypress |
| Error resilience | React `ErrorBoundary` class wrapping message list | Contains render crashes; sidebar + input remain functional |
| Chat history (current) | React `useState`, ephemeral | Simplest path; no DB dependency |
| Chat history (future) | PostgreSQL + Prisma | Persistent, multi-device, queryable for analytics |
| Feedback (current) | `localStorage` | Zero-infra; user-local only |
| Feedback (future) | `feedback` table in PostgreSQL | Aggregatable for model quality monitoring |
