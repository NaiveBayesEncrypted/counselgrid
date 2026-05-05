export type DocumentRecord = {
  id: string;
  title: string;
  source: string;
  text: string;
  createdAt: string;
};

export type ChunkRecord = {
  id: string;
  documentId: string;
  documentTitle: string;
  source: string;
  index: number;
  text: string;
  terms: Set<string>;
  vector: number[];
};

export type Citation = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  source: string;
  excerpt: string;
  score: number;
};

export type Answer = {
  answer: string;
  provider: string;
  citations: Citation[];
  confidence: number;
  metrics: {
    latencyMs: number;
    retrievedChunks: number;
    estimatedTokens: number;
    estimatedCostUsd: number;
  };
};

export type QueryLog = {
  id: string;
  question: string;
  createdAt: string;
  latencyMs: number;
  citationCount: number;
  confidence: number;
  estimatedTokens: number;
  estimatedCostUsd: number;
};
