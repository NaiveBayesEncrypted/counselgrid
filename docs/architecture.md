# CounselGrid Architecture

## MVP Architecture

```mermaid
flowchart LR
  User["User"]
  Web["React Web UI"]
  API["Express API"]
  Store["In-memory document store"]
  Chunker["Chunking + lexical retrieval"]
  Answer["Citation-backed answer builder"]
  Metrics["Metrics + query logs"]

  User --> Web
  Web --> API
  API --> Store
  API --> Chunker
  Chunker --> Answer
  Answer --> Metrics
  Metrics --> Web
```

## Request Flow

1. A user uploads policy text with a title and source.
2. The API validates the payload.
3. The document is split into chunks.
4. Each chunk is tokenized and indexed in memory.
5. A user asks a question.
6. The retrieval layer ranks chunks by term overlap and title boosts.
7. The answer builder returns a grounded response using the top citation.
8. Metrics are logged for latency, estimated tokens, estimated cost, citation count, and confidence.

## Why This MVP Is Useful

The MVP avoids fake AI polish and establishes the product shape:

- Document ingestion.
- Retrieval.
- Citations.
- Confidence.
- Cost and latency metrics.
- UI for business users.

The next iteration can swap the retrieval and answer layer for embeddings and an LLM without changing the user-facing workflow.

## Production Target Architecture

```mermaid
flowchart LR
  Web["Next.js/React app"]
  API["FastAPI or Node API"]
  Auth["Auth + RBAC"]
  Queue["Ingestion queue"]
  ObjectStore["S3 documents"]
  Postgres["Postgres app DB"]
  Vector["pgvector/Qdrant"]
  LLM["LLM provider"]
  Eval["Ragas/DeepEval"]
  Observability["OpenTelemetry + Langfuse"]

  Web --> Auth
  Web --> API
  API --> Postgres
  API --> Queue
  Queue --> ObjectStore
  Queue --> Vector
  API --> Vector
  API --> LLM
  API --> Eval
  API --> Observability
```

## Production Acceptance Criteria

- Tenant-aware document permissions.
- Hybrid retrieval with reranking.
- Citation validation.
- Evaluation dataset with at least 50 questions.
- Prompt injection tests.
- Cost and latency dashboard.
- Audit logs.
- CI/CD.
- Cloud deployment.

