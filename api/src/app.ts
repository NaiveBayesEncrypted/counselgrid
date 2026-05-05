import cors from "cors";
import express from "express";
import { z } from "zod";
import { runSampleEvals } from "./evals.js";
import { CounselGridStore } from "./store.js";

export const store = new CounselGridStore({
  dataPath: process.env.COUNSELGRID_DATA_PATH || "data/counselgrid-store.json",
});
store.seed();

const ingestSchema = z.object({
  title: z.string().min(2).max(140),
  source: z.string().max(180).optional(),
  text: z.string().min(40),
});

const askSchema = z.object({
  question: z.string().min(4).max(500),
});

export function createApp(appStore = store) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "counselgrid-api" });
  });

  app.get("/api/documents", (_req, res) => {
    res.json({ documents: appStore.listDocuments() });
  });

  app.post("/api/documents", (req, res) => {
    const parsed = ingestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid document payload", details: parsed.error.flatten() });
      return;
    }

    res.status(201).json(appStore.addDocument(parsed.data));
  });

  app.post("/api/ask", (req, res) => {
    const parsed = askSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid question payload", details: parsed.error.flatten() });
      return;
    }

    res.json(appStore.ask(parsed.data.question));
  });

  app.get("/api/metrics", (_req, res) => {
    res.json(appStore.metrics());
  });

  app.post("/api/evals/run", (_req, res) => {
    res.json(runSampleEvals(appStore));
  });

  return app;
}
