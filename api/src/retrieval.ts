import { nanoid } from "nanoid";
import type { Answer, ChunkRecord, Citation, DocumentRecord, QueryLog } from "./types.js";
import { generateGroundedAnswer, providerName } from "./llm.js";

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "how",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "with",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 2 && !STOPWORDS.has(term));
}

export function chunkDocument(document: DocumentRecord, maxWords = 105): ChunkRecord[] {
  const words = document.text.split(/\s+/).filter(Boolean);
  const chunks: ChunkRecord[] = [];

  for (let start = 0, index = 0; start < words.length; start += maxWords, index += 1) {
    const text = words.slice(start, start + maxWords).join(" ");
    const terms = new Set(tokenize(`${document.title} ${text}`));
    const vector = vectorize([...terms]);
    chunks.push({
      id: nanoid(),
      documentId: document.id,
      documentTitle: document.title,
      source: document.source,
      index,
      text,
      terms,
      vector,
    });
  }

  return chunks;
}

export function rankChunks(question: string, chunks: ChunkRecord[], limit = 4): Citation[] {
  const queryTerms = tokenize(question);
  if (queryTerms.length === 0) {
    return [];
  }
  const queryVector = vectorize(queryTerms);

  return chunks
    .map((chunk) => {
      const overlap = queryTerms.filter((term) => chunk.terms.has(term)).length;
      const density = overlap / Math.max(queryTerms.length, 1);
      const vectorScore = cosine(queryVector, chunk.vector);
      const titleBoost = queryTerms.some((term) => chunk.documentTitle.toLowerCase().includes(term))
        ? 0.15
        : 0;
      const score = Number((density * 0.55 + vectorScore * 0.35 + titleBoost).toFixed(3));

      return {
        chunkId: chunk.id,
        documentId: chunk.documentId,
        documentTitle: chunk.documentTitle,
        source: chunk.source,
        excerpt: excerptFor(question, chunk.text),
        score,
      };
    })
    .filter((citation) => citation.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function buildAnswer(question: string, citations: Citation[], startedAt: number): Answer {
  const latencyMs = Date.now() - startedAt;
  const estimatedTokens = Math.max(
    120,
    Math.round((question.length + citations.map((citation) => citation.excerpt).join(" ").length) / 4),
  );
  const estimatedCostUsd = Number(((estimatedTokens / 1000) * 0.01).toFixed(5));

  if (citations.length === 0) {
    return {
      answer: generateGroundedAnswer(question, citations),
      provider: providerName(),
      citations: [],
      confidence: 0,
      metrics: {
        latencyMs,
        retrievedChunks: 0,
        estimatedTokens,
        estimatedCostUsd,
      },
    };
  }

  const confidence = Math.min(0.95, Number((0.45 + citations[0].score * 0.45 + citations.length * 0.05).toFixed(2)));

  return {
    answer: generateGroundedAnswer(question, citations),
    provider: providerName(),
    citations,
    confidence,
    metrics: {
      latencyMs,
      retrievedChunks: citations.length,
      estimatedTokens,
      estimatedCostUsd,
    },
  };
}

export function vectorize(terms: string[], dimensions = 32): number[] {
  const vector = Array.from({ length: dimensions }, () => 0);
  for (const term of terms) {
    const index = Math.abs(hashTerm(term)) % dimensions;
    vector[index] += 1;
  }
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value ** 2, 0)) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(5)));
}

function cosine(left: number[], right: number[]) {
  const length = Math.min(left.length, right.length);
  let dot = 0;
  for (let index = 0; index < length; index += 1) {
    dot += left[index] * right[index];
  }
  return Number(dot.toFixed(3));
}

function hashTerm(term: string) {
  let hash = 0;
  for (let index = 0; index < term.length; index += 1) {
    hash = (hash << 5) - hash + term.charCodeAt(index);
    hash |= 0;
  }
  return hash;
}

export function makeQueryLog(question: string, answer: Answer): QueryLog {
  return {
    id: nanoid(),
    question,
    createdAt: new Date().toISOString(),
    latencyMs: answer.metrics.latencyMs,
    citationCount: answer.citations.length,
    confidence: answer.confidence,
    estimatedTokens: answer.metrics.estimatedTokens,
    estimatedCostUsd: answer.metrics.estimatedCostUsd,
  };
}

function excerptFor(question: string, text: string): string {
  const terms = tokenize(question);
  const sentences = text.match(/[^.!?]+[.!?]?/g) ?? [text];
  const best = sentences
    .map((sentence) => ({
      sentence: sentence.trim(),
      hits: terms.filter((term) => sentence.toLowerCase().includes(term)).length,
    }))
    .sort((a, b) => b.hits - a.hits)[0];

  return (best?.sentence || text).slice(0, 420);
}
