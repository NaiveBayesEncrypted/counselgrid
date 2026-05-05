import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { chunkDocument, rankChunks } from "../src/retrieval.js";
import { CounselGridStore } from "../src/store.js";

describe("retrieval", () => {
  it("chunks documents and ranks matching policy text", () => {
    const chunks = chunkDocument({
      id: "doc-1",
      title: "Security Policy",
      source: "security.md",
      text: "Sensitive data requires approved storage. Public AI tools cannot receive customer secrets.",
      createdAt: new Date().toISOString(),
    });

    const ranked = rankChunks("Can I paste customer secrets into public AI tools?", chunks);

    expect(chunks.length).toBe(1);
    expect(ranked[0]?.documentTitle).toBe("Security Policy");
    expect(ranked[0]?.score).toBeGreaterThan(0);
  });
});

describe("api", () => {
  it("answers with citations from seeded documents", async () => {
    const testStore = new CounselGridStore();
    testStore.seed();
    const app = createApp(testStore);
    const response = await request(app)
      .post("/api/ask")
      .send({ question: "What approval is needed for high-risk automated actions?" })
      .expect(200);

    expect(response.body.answer).toContain("AI Usage");
    expect(response.body.provider).toBe("local-grounded");
    expect(response.body.citations.length).toBeGreaterThan(0);
    expect(response.body.metrics.retrievedChunks).toBeGreaterThan(0);
  });

  it("ingests a new document", async () => {
    const app = createApp(new CounselGridStore());
    const response = await request(app)
      .post("/api/documents")
      .send({
        title: "Vendor Review Standard",
        source: "vendor.md",
        text: "New vendors require security review, data handling approval, and contract owner sign-off before production access is granted.",
      })
      .expect(201);

    expect(response.body.document.title).toBe("Vendor Review Standard");
    expect(response.body.chunksCreated).toBe(1);
  });

  it("runs the seeded evaluation suite", async () => {
    const testStore = new CounselGridStore();
    testStore.seed();
    const app = createApp(testStore);
    const response = await request(app).post("/api/evals/run").send({}).expect(200);

    expect(response.body.total).toBeGreaterThan(0);
    expect(response.body.passRate).toBeGreaterThanOrEqual(0.75);
    expect(response.body.results[0]).toHaveProperty("expectedSource");
  });
});
