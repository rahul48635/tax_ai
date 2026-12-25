# TaxAI

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/hero-still.webp">
  <img src="docs/readme/hero.webp" width="100%" alt="Figures fly from Form 16, the AIS and Form 26AS onto an ITR-1 form on a clipboard. A rubber stamp approves the figures, then the tax regime, then the finished form.">
</picture>

### Your tax return, filled in and waiting for your yes

TaxAI reads your Form 16 and AIS, works out your tax under both regimes, and fills in ITR-1 for income
earned in FY 2025-26. It stops three times on the way, and nothing moves on until you approve it.

**This is a student project.** Submitting goes to a practice portal. No return is sent to the Income Tax
Department.

Built with Next.js, LangGraph, LangChain, Groq, Prisma 8 and Neon Postgres. [Run it](#run-it) on your computer in
three steps.

## Nine steps, three stops

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/stops-still.webp">
  <img src="docs/readme/stops.webp" width="100%" alt="A return hops across nine tiles. On the three purple tiles it waits for a rubber stamp, and posts block the way until the stamp lands.">
</picture>

The agent does the white steps. The purple ones are yours. LangGraph saves its place at every stop, so you can
close the browser and come back later. You can also go back a stop and change your mind:

```mermaid
flowchart LR
    figures{{Stop 1: figures}} --> fits{Fits ITR-1?}
    fits -- no --> blocked([Stops and says why])
    fits -- yes --> regime{{Stop 2: regime}}
    regime --> form{{Stop 3: form}}
    form --> receipt([Receipt])
    regime -- go back --> figures
    form -- go back --> regime
    classDef you fill:#6a2fa0,stroke:#6a2fa0,color:#ffffff
    class figures,regime,form you
```

## Old regime or new?

<a href="docs/readme/regimes.stl">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/regimes-still.webp">
    <img src="docs/readme/regimes.webp" width="100%" alt="A turning 3D bar graph of salary against deductions. Blue bars, where the new regime is cheaper, fill most of it. Orange bars, where the old regime is cheaper, fill one corner: salaries of 14 to 24 lakh with 6 to 8 lakh of deductions.">
  </picture>
</a>

Taller bars mean a bigger saving from picking the right regime. On grey squares, both cost the same. Every bar comes
from the app's own calculator, [`lib/tax/calculate.ts`](lib/tax/calculate.ts).

**Turn it around yourself:** on GitHub, open the [3D model](docs/readme/regimes.stl) and drag it. Flat tops mean the new
regime is cheaper, and pointed tops mean the old one is.

| Salary | Deductions in the old regime | New regime tax | Old regime tax | Cheaper |
| ---: | ---: | ---: | ---: | --- |
| ₹10 lakh | ₹2 lakh | ₹0 | ₹65,000 | New, by ₹65,000 |
| ₹15 lakh | ₹4 lakh | ₹97,500 | ₹1,32,600 | New, by ₹35,100 |
| ₹15 lakh | ₹6 lakh | ₹97,500 | ₹85,800 | **Old, by ₹11,700** |
| ₹20 lakh | ₹6 lakh | ₹1,92,400 | ₹2,26,200 | New, by ₹33,800 |
| ₹20 lakh | ₹8 lakh | ₹1,92,400 | ₹1,63,800 | **Old, by ₹28,600** |

These are for someone under 60 with only a salary, filing on time. Deductions are on top of the standard deduction.
At ₹15 lakh, the old regime wins once deductions pass about ₹5.44 lakh.

## Who can read what

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/privacy-still.webp">
  <img src="docs/readme/privacy.webp" width="100%" alt="A Form 16 slides through two gates. In the database it is unreadable code. Inside TaxAI it can be read. Past the second gate, on its way to the language model, the name and PAN are blacked out and only the figures are left.">
</picture>

- **Hidden from the model:** your name, PAN, Aadhaar, phone, email and account numbers.
- **Encrypted in the database:** PAN, date of birth, address, bank account and the text of your documents. The files
  you upload are not kept.
- **Checked:** every figure must match words in the document. Anything that doesn't, or that differs between documents,
  is highlighted for you.
- **Final:** your last approval covers only the exact form you saw, and one filing can be submitted only once.

One return, from upload to receipt:

```mermaid
sequenceDiagram
    actor You
    participant TaxAI
    participant Neon as Neon database
    participant Groq as Groq model
    You->>TaxAI: Form 16, AIS and proofs
    TaxAI->>Neon: Their text, encrypted
    TaxAI->>Groq: The text, without who you are
    Groq-->>TaxAI: Figures, with the words they came from
    TaxAI->>TaxAI: Check each figure against the document
    TaxAI-->>You: Stop 1: are these figures right?
    You->>TaxAI: Yes
    TaxAI->>TaxAI: Work out the tax in both regimes
    TaxAI->>Groq: Both results and the matching rule notes
    Groq-->>TaxAI: A plain explanation
    TaxAI-->>You: Stop 2: which regime?
    You->>TaxAI: The new one
    TaxAI-->>You: Stop 3: is this form right?
    You->>TaxAI: Yes, this exact form
    TaxAI->>Neon: One practice submission
    TaxAI-->>You: Receipt
```

## Answers you can check

Questions about tax rules are answered from a set of rule notes, not from the model's memory. This is the RAG part. A
keyword search (BM25) finds the notes, because terms like "80D" need exact matches.

```mermaid
flowchart LR
    ask([Your question]) --> search[Find the matching rule notes]
    search --> write[Groq writes a short answer from them]
    write --> check{Do its numbers match the notes?}
    check -- yes --> answer([The answer, with its sources])
    check -- no --> note([The rule note itself])
```

## What's inside

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/inside-still.webp">
  <img src="docs/readme/inside.webp" width="100%" alt="The app opens into five layers: pages, safety checks, the agent, data access and the database. A document travels down to be stored, up to the agent, out to the Groq model and back, and on to the pages.">
</picture>

| Part | Where |
| --- | --- |
| Pages | `app/`, `components/` |
| The agent and its three stops, in LangGraph | `lib/agent/graph.ts` |
| Reading documents, with LangChain and Groq | `lib/agent/extract.ts` |
| Matching documents against each other | `lib/agent/reconcile.ts` |
| Tax rates, limits and calculator (plain code, no model) | `lib/tax/` |
| Rule notes and search (RAG) | `lib/rag/` |
| Practice portal | `lib/portal.ts` |
| API docs, written from the routes' own checks | `lib/openapi.ts` |
| Sign-in, emailed password links and email | `lib/auth.ts`, `lib/password.ts`, `lib/mail.ts` |
| Limits on sign-ins, emailed links and questions, in Redis when it's set up | `lib/ratelimit.ts`, `lib/redis.ts` |
| Docker setup, with Postgres and Redis | `compose.yaml`, `Dockerfile` |
| Error reports, without personal data | `lib/reports.ts` |
| Tables, with Prisma 8 | `src/prisma/contract.prisma`, `lib/db.ts` |

The tables:

```mermaid
erDiagram
    User ||--o| Profile : has
    User ||--o{ Document : uploads
    User ||--o{ Filing : starts
    Filing ||--o{ AuditEvent : records
    Filing ||--o| PracticeSubmission : "is submitted as"
    User {
        string id PK
        string email UK
        string passwordHash "empty with Google"
    }
    Profile {
        string userId PK
        string panEnc "encrypted"
        string bankAccountEnc "encrypted"
    }
    Document {
        string id PK
        string kind
        string textEnc "encrypted"
    }
    Filing {
        string id PK
        string assessmentYear
        string status
    }
    AuditEvent {
        string id PK
        string action
        string detail
    }
    PracticeSubmission {
        string filingId PK
        string ackNumber UK
    }
```

The database checks some rules itself, so a mistake in the code can't break them: one return in progress per person, one
submitted return per person and year, no submitted return without a receipt, and only known values for a status, a kind
of document or a situation. Deleting a user deletes everything in these tables that belongs to them.

LangSmith tracing is optional. Set `LANGSMITH_TRACING=true` and `LANGSMITH_API_KEY`. Inputs and outputs stay hidden,
because they contain tax data.

## Run it

You need Node.js 24 LTS or newer (22.18 or later in version 22 also works), a Neon database and a Groq key.

1. `npm ci`
2. Put `DATABASE_URL` and `GROQ_API_KEY` in `.env` (`env.example` lists every setting).
   Neon's address works as it is, pooled or not.
3. `npm run dev`, then open http://localhost:3000

`npm run dev` starts with `npm run setup`, which only adds what is missing: secrets in `.env`, a
database named `taxai` on the server in `DATABASE_URL`, and the tables in it. It never changes
existing settings or the database that `DATABASE_URL` names.

### Run it with Docker

This needs only Docker Desktop: no Node.js and no Neon account.

1. Copy `env.example` to `.env`. Add your `GROQ_API_KEY`, or set `DEMO_READER=true` to try the samples without one.
2. `docker compose up --build`, then open http://localhost:3000

Its email goes to an inbox of its own at http://localhost:8025, so the link to create an account is there.

```mermaid
flowchart LR
    you([Your browser]) -->|localhost:3000| app
    subgraph web [web network]
        app[app]
    end
    subgraph data [data network, closed to the outside]
        db[(Postgres)]
        redis[(Redis)]
    end
    app --> db
    app --> redis
    db -.- v1[/db-data volume/]
    redis -.- v2[/redis-data volume/]
```

A `setup` container runs first. It adds missing secrets to `.env` and creates the tables, then stops. The database here
is a new, empty one: the one in `DATABASE_URL` is not used or changed. Stop `npm run dev` first, because both use port
3000.

`docker compose down` stops everything and keeps the data. Adding `--volumes` deletes the data as well.

### Good to know

**Try it with the samples.** Upload the files in `samples/` and enter PAN `ABCPE1234F`. To try it without Groq, set
`DEMO_READER=true`. On Groq's free plan, long documents take a few minutes to read, because it limits how much can be
sent each minute.

**Dates.** Setup adds `DEMO_FILING_DATE=2026-07-15`, because the old regime can only be chosen in a return filed by 31
July 2026. Leave it empty (`DEMO_FILING_DATE=`) to apply the rules for today's date.

**Email.** Creating an account and replacing a forgotten password both start with an emailed link. `npm run dev` prints
the email in the terminal until you set `SMTP_URL`, for example `smtps://you%40gmail.com:app-password@smtp.gmail.com` with
a Gmail app password. A production server needs `SMTP_URL`, and `NEXTAUTH_URL` with its real address, or nobody can sign
up with a password. A link works once, for one hour. Accounts made before links existed never proved their address: they
do so the first time they use a link or Google.

**Deleting an account.** "Your details" has a button for it. It removes the account and everything saved about it,
including the agent's progress in the `taxai_agent` tables.

**Google sign-in.** Add `http://localhost:3000/api/auth/callback/google` to the authorised redirect URIs of your OAuth
client in Google Cloud.

**Redis.** This is optional. Set `REDIS_URL` to keep one count of sign-ins, emailed links and questions for every server, for
example with a database from Upstash and its `rediss://` address. Docker Compose brings its own. If it isn't set, or can't
be reached, each server counts by itself. The keys are hashed, so no email address is stored there.

**Sentry.** This is optional. Set `NEXT_PUBLIC_SENTRY_DSN` to get a report when something breaks. A report holds the type
of the error, where it happened in the code, and the page or route. Documents, figures, names, request bodies, cookies and
the wording of most errors are left out, because this is tax data (`lib/reports.ts`). There are no click trails or screen
recordings.

### See the API

http://localhost:3000/docs lists every route and lets you try it. Sign in first, because most routes need an account.
The OpenAPI 3.1 file behind that page is at `/api/openapi`, ready to import into Postman.

It is built from the same zod checks that the routes run, so a changed limit shows up by itself. After adding a route,
describe it in `lib/openapi.ts`. `npm test` fails if one is missing.

### Checks on every pull request

GitHub runs `.github/workflows/checks.yml`: a clean install, lint, types, tests and a production build. It needs no
secrets. The tests of the tables run there against a new Postgres. To run them yourself, set `TEST_DATABASE_URL` to an
empty server you don't mind them writing to, never your real one, and run `npm run db:migrate` with `DATABASE_URL` set to
the same address first. It also starts the Docker Compose setup and creates an account in it. To make it a gate, protect `main` in the repository settings and require the check to pass before merging.

### Change the tables

1. Edit `src/prisma/contract.prisma`.
2. `npx prisma contract emit` updates the generated files next to it.
3. `npx prisma migration plan --name what_changed` writes a migration to `migrations/app`. Read it first.
4. Restart `npm run dev`, which applies it. Commit all of these files.

### Turn the pictures around

The pictures on this page are three.js scenes. Open [`docs/readme/scenes.html`](docs/readme/scenes.html) from your copy
of the project in a browser, and drag to look around.

## Not covered yet

- Real filing. It needs registration as an e-Return Intermediary, or a JSON file in the department's ITR-1 format.
- Rent, capital gains, business income, foreign assets, or income above ₹50 lakh.
- Interest under sections 234A, 234B and 234C, 80D for parents, 80G donations, and the salary-based limit on 80CCD(2).
- Scanned documents, and the encrypted JSON version of the AIS.
- The agent's saved progress holds income figures unencrypted (never PAN or bank details). Restrict access to the database.
