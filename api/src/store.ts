import { nanoid } from "nanoid";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { Answer, ChunkRecord, DocumentRecord, QueryLog } from "./types.js";
import { buildAnswer, chunkDocument, makeQueryLog, rankChunks } from "./retrieval.js";

type StoreSnapshot = {
  documents: DocumentRecord[];
  queryLogs: QueryLog[];
};

export class CounselGridStore {
  private documents = new Map<string, DocumentRecord>();
  private chunks: ChunkRecord[] = [];
  private queryLogs: QueryLog[] = [];
  private dataPath?: string;

  constructor(options: { dataPath?: string } = {}) {
    this.dataPath = options.dataPath ? resolve(options.dataPath) : undefined;
    this.load();
  }

  addDocument(input: { title: string; source?: string; text: string }) {
    const document: DocumentRecord = {
      id: nanoid(),
      title: input.title.trim(),
      source: input.source?.trim() || "manual-upload",
      text: input.text.trim(),
      createdAt: new Date().toISOString(),
    };

    const chunks = chunkDocument(document);
    this.documents.set(document.id, document);
    this.chunks.push(...chunks);
    this.save();

    return {
      document,
      chunksCreated: chunks.length,
    };
  }

  listDocuments() {
    return [...this.documents.values()].map((document) => ({
      id: document.id,
      title: document.title,
      source: document.source,
      createdAt: document.createdAt,
      characters: document.text.length,
      chunks: this.chunks.filter((chunk) => chunk.documentId === document.id).length,
    }));
  }

  ask(question: string): Answer {
    const startedAt = Date.now();
    const citations = rankChunks(question, this.chunks);
    const answer = buildAnswer(question, citations, startedAt);
    this.queryLogs.unshift(makeQueryLog(question, answer));
    this.queryLogs = this.queryLogs.slice(0, 50);
    this.save();
    return answer;
  }

  metrics() {
    const totalQueries = this.queryLogs.length;
    const totalCost = this.queryLogs.reduce((sum, log) => sum + log.estimatedCostUsd, 0);
    const avgLatency =
      totalQueries === 0
        ? 0
        : Math.round(this.queryLogs.reduce((sum, log) => sum + log.latencyMs, 0) / totalQueries);
    const avgConfidence =
      totalQueries === 0
        ? 0
        : Number(
            (
              this.queryLogs.reduce((sum, log) => sum + log.confidence, 0) / totalQueries
            ).toFixed(2),
          );

    return {
      documents: this.documents.size,
      chunks: this.chunks.length,
      totalQueries,
      avgLatencyMs: avgLatency,
      avgConfidence,
      estimatedCostUsd: Number(totalCost.toFixed(5)),
      recentQueries: this.queryLogs.slice(0, 8),
    };
  }

  seed() {
    if (this.documents.size > 0) {
      return;
    }

    this.addDocument({
      title: "Remote Work Policy",
      source: "hr-policy-v1.md",
      text:
        "Employees may work remotely up to three days per week with manager approval. Remote work requires secure Wi-Fi, company device usage, and availability during core collaboration hours from 10 AM to 3 PM local team time. Exceptions require written approval from the department lead.",
    });
    this.addDocument({
      title: "AI Usage And Data Handling Standard",
      source: "security-ai-standard.md",
      text:
        "Sensitive customer data must not be pasted into public AI tools. Approved AI systems must log usage, enforce role-based access, retain citations for generated answers, and support audit review. High-risk automated actions require human approval before execution.",
    });
    this.addDocument({
      title: "Incident Response Runbook",
      source: "ops-runbook.md",
      text:
        "Severity one incidents require immediate acknowledgement, customer impact assessment, timeline creation, and communication updates every thirty minutes. Remediation steps that change production state must be approved by the incident commander and recorded in the postmortem.",
    });
  }

  private load() {
    if (!this.dataPath || !existsSync(this.dataPath)) {
      return;
    }

    const snapshot = JSON.parse(readFileSync(this.dataPath, "utf-8")) as StoreSnapshot;
    this.documents = new Map(snapshot.documents.map((document) => [document.id, document]));
    this.chunks = snapshot.documents.flatMap((document) => chunkDocument(document));
    this.queryLogs = snapshot.queryLogs ?? [];
  }

  private save() {
    if (!this.dataPath) {
      return;
    }

    mkdirSync(dirname(this.dataPath), { recursive: true });
    const snapshot: StoreSnapshot = {
      documents: [...this.documents.values()],
      queryLogs: this.queryLogs,
    };
    writeFileSync(this.dataPath, JSON.stringify(snapshot, null, 2));
  }
}
