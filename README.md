# CounselGrid

CounselGrid is a small AI support assistant I built to explore what a useful business chatbot should look like when it is grounded in company policy instead of free-form guessing.

The demo focuses on a practical support workflow: ingest policy text, split it into searchable passages, retrieve the most relevant sources for a question, return an answer with citations, and track basic quality signals like confidence, latency, provider mode, token estimates, and retrieval accuracy.

## Why I Built It

A lot of support automation demos stop at a chat box. I wanted this project to show the parts that matter in a real internal tool:

- Can the answer be traced back to source material?
- Can the system be evaluated with known questions?
- Can a manager see whether responses are fast, cheap, and grounded?
- Can new policy text be added without changing the app?

## What It Does

- Seeds a small internal policy corpus.
- Accepts new policy text through an ingestion endpoint.
- Chunks documents into retrievable passages.
- Scores passages against support questions.
- Returns grounded answers with source citations.
- Tracks confidence, latency, token estimates, provider mode, and estimated cost.
- Runs a seeded retrieval evaluation suite.
- Provides a browser UI for testing questions, viewing citations, and checking metrics.
- Persists ingested documents and recent queries to a local JSON store.
- Uses a deterministic local provider abstraction so the system can be tested before connecting an external LLM.

## Tech Stack

- API: Node.js, Express, TypeScript, Zod
- Web: React, Vite, TypeScript
- Testing: Vitest, Supertest
- Retrieval: local vector-style scoring with hashed term vectors
- Persistence: local JSON store through `COUNSELGRID_DATA_PATH`

## Run Locally

```bash
npm install
npm run dev:api
npm run dev:web
```

Open `http://127.0.0.1:5174`.

The API runs on `http://127.0.0.1:8787`.

Optional persistence path:

```bash
COUNSELGRID_DATA_PATH=data/counselgrid-store.json npm run dev:api
```

## Test And Build

```bash
npm test
npm run build
```

## Project Structure

```text
api/
  src/
    app.ts          Express app and routes
    llm.ts          local provider abstraction for grounded answer generation
    retrieval.ts    passage scoring and answer grounding
    store.ts        policy/document store with optional local persistence
    evals.ts        seeded retrieval evaluation
  test/             API and retrieval tests
web/
  src/              React interface
docs/
  architecture.md   architecture notes
  case-study.md     portfolio case study
evals/
  sample-questions.json
```

## Current Limitations

This is intentionally an MVP. It now has local persistence and vector-style scoring, but it still uses a deterministic local provider so it can run without paid cloud accounts. The next version would add Postgres, pgvector or Qdrant, tenant workspaces, authentication, and hosted observability.

## What I Would Improve Next

- Replace local hashed vectors with embeddings and a vector database.
- Add OpenAI/Anthropic provider support behind the existing provider abstraction.
- Store documents and query events in Postgres.
- Add auth, roles, and tenant isolation.
- Add OpenTelemetry traces and an eval dashboard.
- Ship a Docker Compose setup for API, web, Postgres, and vector search.

## CI

GitHub Actions runs `npm test` and `npm run build` on pushes and pull requests.
