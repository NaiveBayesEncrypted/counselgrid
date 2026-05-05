# CounselGrid Case Study Draft

## Summary

CounselGrid is a cited RAG-style policy search product for legal, HR, compliance, and operations teams. The MVP establishes the core production workflow: ingest documents, retrieve grounded passages, answer with citations, and measure confidence, latency, token estimates, and cost.

## Problem

Internal policy knowledge is scattered across documents and hard to search. A generic chatbot is risky because it can answer without sources. Compliance-sensitive workflows need grounded answers, citations, auditability, and a clear path to evaluation.

## Constraints

- Answers must be grounded in indexed documents.
- Citations must identify source documents.
- Users need confidence and failure states.
- The system must expose operational metrics.
- The architecture must support future auth, tenant isolation, vector search, and evals.

## Solution

The MVP uses a React web app and TypeScript API. The API validates documents, chunks text, tokenizes passages, ranks relevant chunks for a question, and returns an answer with citations. Query logs track operational metrics.

## Current Metrics

- Documents indexed.
- Chunks indexed.
- Total queries.
- Average latency.
- Average confidence.
- Estimated query cost.

## Next Steps

- Add pgvector or Qdrant.
- Add OpenAI/Anthropic generated answers.
- Add retrieval evaluation set.
- Add auth/RBAC.
- Add persisted storage.
- Deploy API and web app.

