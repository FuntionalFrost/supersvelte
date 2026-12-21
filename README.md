# 🚀 SuperSvelte

> **The Batteries-Included, Zero-Codegen Full-Stack Svelte 5 Framework.**
> Built with SvelteKit, Svelte 5 Runes, Yaxa UI, OpenAPI 3.1 RPC, Better Auth, Polar Payments, Neon Postgres, Drizzle ORM, and Upstash Redis.

[![Live Demo](https://img.shields.io/badge/Live_Demo-supersvelte.netlify.app-00C7B7?style=flat&logo=netlify&logoColor=white)](https://supersvelte.netlify.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/FunctionalFrost/supersvelte?style=social)](https://github.com/FunctionalFrost/supersvelte)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/FunctionalFrost/supersvelte)

[🌐 **Live Demo**](https://supersvelte.netlify.app) &nbsp;•&nbsp; [📖 **Documentation**](https://supersvelte.netlify.app/docs) &nbsp;•&nbsp; [🧪 **Diagnostic Sandbox**](https://supersvelte.netlify.app/test) &nbsp;•&nbsp; [⚡ **API Swagger Docs**](https://supersvelte.netlify.app/api/docs) &nbsp;•&nbsp; [🚀 **1-Click Deploy**](https://app.netlify.com/start/deploy?repository=https://github.com/FunctionalFrost/supersvelte)

---

## 📌 Overview

**SuperSvelte** is an enterprise-grade, 100% free and open-source full-stack SaaS boilerplate engineered for speed, type safety, and developer autonomy under the **MIT License**. It combines the fine-grained reactivity of **Svelte 5 Runes** and **Yaxa UI** with **native SvelteKit + Yaxa OpenAPI 3.1 RPC** endpoints, providing instant end-to-end type safety without build watchers or external codegen steps.

### ✨ Key Highlights

- **⚡ Svelte 5 Runes:** Fine-grained reactivity powered by `$state`, `$derived`, `$effect`, `$props`, and snippets with 0 Virtual DOM overhead.
- **🔥 0-Codegen OpenAPI RPC:** Native SvelteKit `+server.ts` routes built with `yaxaEndpoint` & Zod automatically infer client types (`createApiClient<AppApi>()`) while generating live OpenAPI 3.1 specs and interactive **Scalar / Swagger UI** docs at `/api/docs`.
- **🎨 Modern UI with Yaxa:** Clean, accessible UI components and design system built with [Yaxa](https://yaxa.vercel.app/) and Tailwind CSS v4.
- **📚 In-App Documentation Engine:** Built-in documentation portal at `/docs` with Yaxa-powered `<Markdown>` & `<CodeBlock>` rendering, responsive navigation drawer, real-time search filtering, and table of contents.
- **🖼️ Dynamic Social Card Generator:** Zero-binary vector Open Graph image generation at `/api/og` for high-resolution Twitter and LinkedIn previews.
- **💳 Turnkey Polar.sh SaaS Billing Engine:** Production-ready Merchant of Record (MoR) integration, checkout sessions, customer portal, and signature-verified webhooks to monetize your SaaS.
- **🔒 Declarative Feature Gating & RBAC:** Protect frontend UI with `<Gate requiredPlan="pro">`, secure backend endpoints with `requirePlan('pro')` Yaxa endpoint guards, and enforce role-based access control (Admin, Owner, Member).
- **🏢 Multi-Tenant Workspaces:** Organization switching, invitation management via `/accept-invitation/[id]`, and Better Auth session synchronization.
- **🐘 Serverless Database & Caching:** Neon Postgres paired with Drizzle ORM for type-safe database queries, a durable Postgres job queue (`waitUntil` + `createCronHandler`), and Upstash Redis for sliding-window rate limiting and SSE streaming.
- **📦 Unified Management CLI:** Django/Laravel-style management interface (`pnpm manage`) for promoting admins, issuing test licenses, and viewing database analytics.
- **🧪 Colocated Test Bench & Testing:** Modular diagnostic sandbox at `/test` covering live RPC, cache, and SSE, plus automated Vitest unit and integration testing.

---

## 🛠️ Tech Stack

| Domain               | Technology                                                                        | Description                                                           |
| -------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Frontend**         | [SvelteKit](https://kit.svelte.dev/) & [Svelte 5](https://svelte.dev/)            | Runes reactivity, filesystem routing, and hybrid SSG/SSR              |
| **Styling & UI**     | [Yaxa UI](https://yaxa.vercel.app/) & [Tailwind CSS v4](https://tailwindcss.com/) | Accessible UI primitives with Lucide icons & design tokens            |
| **API Layer**        | [SvelteKit](https://kit.svelte.dev/) & [Yaxa Server](https://yaxa.vercel.app/)    | Type-safe `yaxaEndpoint` OpenAPI 3.1 RPC + Scalar / Swagger UI        |
| **Payments & MoR**   | [Polar](https://polar.sh/)                                                        | Global tax compliance, hosted checkout, customer portal, and webhooks |
| **Authentication**   | [Better Auth](https://www.better-auth.com/)                                       | Sessions, OAuth, Organizations / Multi-tenancy, and Admin plugins     |
| **Database & ORM**   | [Neon Postgres](https://neon.tech/) & [Drizzle ORM](https://orm.drizzle.team/)    | Serverless Postgres with strict TypeScript schemas & relations        |
| **Cache & Realtime** | [Upstash Redis](https://upstash.com/) & Drizzle Jobs                              | Sliding-window rate limiting, Postgres job queue, and SSE streaming   |
| **Storage & Mail**   | UploadThing, S3 / R2 / MinIO & Resend                                             | Direct-to-cloud storage and Svelte 5 component-rendered emails        |

---

## 📁 Project Structure

```text
supersvelte/
├── .github/
│   ├── ISSUE_TEMPLATE/                 # Bug report template
│   ├── workflows/ci.yml                # Automated GitHub Actions CI pipeline
│   └── PULL_REQUEST_TEMPLATE.md
│
├── scripts/
│   ├── manage.ts                       # Unified Management CLI (pnpm manage)
│   ├── scaffold-resource.ts            # CLI entity generator (pnpm make:resource)
│   └── seed.ts                         # Neon DB seeder script (pnpm db:seed)
│
├── src/
│   ├── app.d.ts                        # Better Auth session & App.Locals typing
│   ├── app.html
│   ├── hooks.server.ts                 # Yaxa SEO/sitemap/robots/llms hook, Better Auth & rate limiting
│   ├── site.config.ts                  # Centralized site, navigation & SEO metadata
│   │
│   ├── lib/
│   │   ├── api-client.ts               # Type-safe Yaxa RPC client (createApiClient<AppApi>)
│   │   ├── auth-client.ts              # Better Auth browser client
│   │   ├── docs/                       # Built-in documentation registry & guides
│   │   │   └── index.ts
│   │   ├── index.ts                    # Library root export
│   │   ├── realtime.svelte.ts          # SSE EventSource reactive rune store
│   │   ├── s3.ts                       # Client S3/R2 presigned upload helpers
│   │   ├── uploadthing.ts              # UploadThing client helpers
│   │   ├── utils.ts                    # Tailwind cn() helpers
│   │   │
│   │   ├── components/                 # Custom UI & showcase components
│   │   │   ├── CodeComparison.svelte
│   │   │   ├── ContactEmailBadge.svelte
│   │   │   ├── Counter.svelte          # Reactive Svelte 5 demo counter
│   │   │   ├── Counter.test.ts         # Colocated component unit test
│   │   │   ├── GithubIcon.svelte
│   │   │   ├── Logo.svelte
│   │   │   ├── PolarCheckout.svelte    # Polar hosted checkout launcher
│   │   │   ├── SuperSvelteVsOthers.svelte
│   │   │   └── ThemeToggle.svelte      # Dark/light mode switcher
│   │   │
│   │   ├── config/
│   │   │   ├── code-comparisons.ts     # Code preview matrices
│   │   │   ├── comparison.ts           # Marketing feature comparisons
│   │   │   └── pricing.ts              # Polar demo tiers & feature lists
│   │   │
│   │   ├── emails/                     # Transactional email templates
│   │   │   ├── LicenseConfirmationEmail.svelte
│   │   │   └── WelcomeEmail.svelte     # Svelte 5 SSR-rendered email
│   │   │
│   │   └── server/                     # Backend infrastructure & services
│   │       ├── email.ts                # Resend client, Svelte SSR renderer & dev store
│   │       ├── polar.ts                # Polar Server SDK client instance
│   │       ├── ratelimit.ts            # Upstash Redis & sliding-window rate limiter
│   │       ├── s3.ts                   # S3 / R2 / MinIO presigned & bucket helpers
│   │       ├── uploadthing.ts          # UploadThing file router definition
│   │       ├── utapi.ts                # UploadThing Server API client
│   │       ├── utils.ts                # Server utility helpers & RFC cookie parser
│   │       │
│   │       ├── openapi.ts              # Shared OpenAPI 3.1 endpoint registry
│   │       │
│   │       ├── api/                    # API Unit & RPC Tests
│   │       │   └── rpc.test.ts         # Native endpoint & OpenAPI verification tests
│   │       │
│   │       ├── auth/                   # Better-Auth configuration & guards
│   │       │   ├── guards.ts           # requirePlan() Yaxa endpoint guard
│   │       │   └── index.ts            # Better-Auth server instance & plugins
│   │       │
│   │       ├── db/                     # Neon Postgres & Drizzle ORM
│   │       │   ├── auth.schema.ts      # Better Auth generated tables
│   │       │   ├── index.ts            # Database client instance
│   │       │   ├── queries.ts          # Cached queries & Redis invalidation
│   │       │   └── schema.ts           # Application tables & relations
│   │       │
│   │       └── queue/                  # Drizzle Postgres durable job queue
│   │           └── index.ts            # Typed Zod job dispatcher, retries & cron sweep
│   │
│   └── routes/
│       ├── +error.svelte               # Custom branded error boundary (404/403/500)
│       ├── +layout.server.ts           # Root session & purchase loader
│       ├── +layout.svelte              # Root shell with YaxaApp & CommandPalette
│       ├── layout.css
│       │
│       ├── (app)/                      # Authenticated Application Shell
│       │   ├── +layout.server.ts
│       │   ├── +layout.svelte          # App sidebar & workspace layout
│       │   ├── dashboard/              # User Dashboard (/dashboard)
│       │   │   ├── billing/            # License & billing portal (/dashboard/billing)
│       │   │   ├── +page.server.ts
│       │   │   └── +page.svelte
│       │   └── settings/
│       │       └── team/               # Workspace & member management (/settings/team)
│       │           └── +page.svelte
│       │
│       ├── (auth)/                     # Authentication Flow Pages
│       │   ├── +layout.svelte
│       │   ├── login/                  # Sign In (/login)
│       │   └── signup/                 # Register (/signup)
│       │
│       ├── (marketing)/                # Public Landing & Marketing Pages
│       │   ├── +layout.svelte
│       │   ├── +page.svelte            # Landing page with architecture & monetization showcase
│       │   ├── contact/+page.svelte    # Contact & support (/contact)
│       │   ├── privacy/+page.svelte    # Privacy policy (/privacy)
│       │   ├── refunds/+page.svelte    # Refund policy (/refunds)
│       │   ├── terms/+page.svelte      # Terms of service (/terms)
│       │   ├── vs/+page.svelte         # Competitor comparison matrix (/vs)
│       │   └── welcome/                # Post-checkout onboarding (/welcome)
│       │
│       ├── accept-invitation/
│       │   └── [id]/                   # Workspace Invitation Acceptor (/accept-invitation/:id)
│       │
│       ├── admin/                      # Protected Admin Dashboard (/admin)
│       │
│       ├── api/                        # Standalone Endpoints & Webhooks
│       │   ├── checkout/+server.ts     # Polar checkout session endpoint
│       │   ├── dev/last-email/+server.ts # Local dev email HTML/JSON preview
│       │   ├── doc/+server.ts          # Raw OpenAPI 3.1 JSON specification
│       │   ├── docs/+server.ts         # Interactive Scalar / Swagger UI docs
│       │   ├── download/+server.ts     # GitHub source ZIP archive redirect
│       │   ├── echo/+server.ts         # Diagnostic Zod echo endpoint
│       │   ├── og/+server.ts           # Dynamic vector social card generator (1200x630)
│       │   ├── portal/+server.ts       # Polar customer portal redirect
│       │   ├── cron/jobs/+server.ts    # Cron-triggered Drizzle job queue worker
│       │   ├── projects/               # Tenant-scoped project CRUD endpoints
│       │   ├── rate-limited-test/+server.ts # Rate limit diagnostic endpoint
│       │   ├── realtime/+server.ts     # Authenticated yaxaSSE heartbeat stream
│       │   ├── s3/presign/+server.ts   # S3 / R2 / MinIO presigned PUT endpoint
│       │   ├── test-queue/+server.ts   # Dev-only job queue dispatcher
│       │   ├── uploadthing/+server.ts  # UploadThing file upload endpoint
│       │   ├── v1/verify-license/+server.ts # License key verification API
│       │   └── webhooks/polar/         # Polar HMAC-verified webhook receiver
│       │
│       ├── docs/                       # In-App Documentation Engine (/docs)
│       │
│       ├── test/                       # Diagnostic Bench & Infrastructure Suite (/test)
│       │
│       └── test-gate/                  # Dev-only Feature Gating Diagnostic (/test-gate)
│
├── Containerfile                       # Multi-stage Node container build
├── netlify.toml                        # Netlify build & security headers config
├── tests/
│   ├── setup.ts                        # Global Vitest configuration & runtime mocks
│   └── unit/                           # Server hook & SEO unit tests
```

---

## ⚡ Quick Start

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/FunctionalFrost/supersvelte.git
cd supersvelte
pnpm install
```

### 2. Configure Environment Variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Ensure the following core variables are configured:

- `DATABASE_URL`: Connection string for Neon Postgres.
- `BETTER_AUTH_SECRET`: 32-byte secret key for session encryption (`openssl rand -hex 32`).
- `POLAR_ACCESS_TOKEN` & `POLAR_WEBHOOK_SECRET`: Polar API credentials for SaaS billing demo.
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`: Upstash Redis cache and rate limiting.
- `RESEND_API_KEY`: Resend API key for transactional emails.
- `UPLOADTHING_TOKEN`: UploadThing credentials for direct file uploads.

### 3. Generate Database Schemas & Push Migrations

```bash
pnpm auth:schema
pnpm db:push
```

### 4. Start the Development Server

```bash
pnpm dev
```

- **Application:** `http://localhost:5173`
- **In-App Documentation:** `http://localhost:5173/docs`
- **Dynamic Social Card Preview:** `http://localhost:5173/api/og?title=SuperSvelte`
- **Diagnostic Workbench:** `http://localhost:5173/test`
- **Swagger UI Docs:** `http://localhost:5173/api/docs`
- **OpenAPI 3.1 Spec JSON:** `http://localhost:5173/api/doc`

---

## 🛠️ Developer Productivity Commands

```bash
# Unified Management CLI (Admins, Test Licenses, Database Stats)
pnpm manage                                  # Launch interactive CLI menu
pnpm manage createsuperuser                  # Create a new admin user interactively
pnpm manage make:admin user@example.com      # Promote existing user to admin
pnpm manage make:license user@example.com pro # Generate manual test license key
pnpm manage stats                            # View live users, orgs & purchases

# Generate a full CRUD entity slice (Drizzle Schema + OpenAPI SvelteKit Route)
pnpm make:resource invoice                   # Omit argument for interactive prompt

# Build production container image (uses @sveltejs/adapter-node via DEPLOY_TARGET=node)
docker build -t supersvelte -f Containerfile .

# Run end-to-end type safety checks across Svelte 5 Runes and TypeScript
pnpm check

# Run automated tests
pnpm test          # Lightning-fast Vitest unit & integration tests
pnpm test:coverage # Generate code coverage report

# Format and lint codebase
pnpm format
pnpm lint
```

---

## 🤝 Contributing

Contributions are warmly welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct, development setup, and pull request process.

- **Bug Reports & Issues:** Please submit an issue using our [Bug Report Template](https://github.com/FunctionalFrost/supersvelte/issues/new?template=bug_report.yml).
- **Security Vulnerabilities:** Please review our [Security Policy](SECURITY.md) and report issues privately to `devfrost@protonmail.com`.

---

## 📄 License

SuperSvelte is open-source software licensed under the **[MIT License](LICENSE)**.
Feel free to use it for personal, commercial, or client applications with zero royalties.
