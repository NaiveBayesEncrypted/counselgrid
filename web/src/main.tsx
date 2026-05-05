import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BadgeCheck,
  BookOpenText,
  BrainCircuit,
  FilePlus2,
  Gauge,
  Library,
  LockKeyhole,
  Search,
  ShieldCheck,
  TestTube2,
} from "lucide-react";
import "./styles.css";

const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8787";

type DocumentSummary = {
  id: string;
  title: string;
  source: string;
  createdAt: string;
  characters: number;
  chunks: number;
};

type Citation = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  source: string;
  excerpt: string;
  score: number;
};

type Answer = {
  answer: string;
  citations: Citation[];
  confidence: number;
  metrics: {
    latencyMs: number;
    retrievedChunks: number;
    estimatedTokens: number;
    estimatedCostUsd: number;
  };
};

type Metrics = {
  documents: number;
  chunks: number;
  totalQueries: number;
  avgLatencyMs: number;
  avgConfidence: number;
  estimatedCostUsd: number;
};

type EvalResult = {
  passed: number;
  total: number;
  passRate: number;
  results: Array<{
    question: string;
    expectedSource: string;
    passed: boolean;
    confidence: number;
    topSource: string | null;
  }>;
};

function App() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [question, setQuestion] = useState("What rules apply to sensitive customer data in AI tools?");
  const [title, setTitle] = useState("Customer Escalation Policy");
  const [source, setSource] = useState("support-policy.md");
  const [text, setText] = useState(
    "Customer escalations must be acknowledged within one business hour. Support agents may summarize customer context with approved AI tools only when sensitive data is redacted. Refund approvals above $500 require manager review and an audit note.",
  );
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [evalResult, setEvalResult] = useState<EvalResult | null>(null);

  const confidenceLabel = useMemo(() => {
    if (!answer) return "Awaiting query";
    if (answer.confidence >= 0.8) return "High-confidence answer";
    if (answer.confidence >= 0.5) return "Needs reviewer scan";
    return "Insufficient evidence";
  }, [answer]);

  async function refresh() {
    const [documentsResponse, metricsResponse] = await Promise.all([
      fetch(`${API_URL}/api/documents`),
      fetch(`${API_URL}/api/metrics`),
    ]);
    const documentsData = await documentsResponse.json();
    const metricsData = await metricsResponse.json();
    setDocuments(documentsData.documents);
    setMetrics(metricsData);
  }

  useEffect(() => {
    refresh().catch(() => {
      setNotice("Start the API on port 8787 to load seeded documents and metrics.");
    });
  }, []);

  async function ask(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await response.json();
      setAnswer(data);
      await refresh();
    } catch {
      setNotice("Could not reach the CounselGrid API.");
    } finally {
      setLoading(false);
    }
  }

  async function ingest(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, source, text }),
      });
      if (!response.ok) throw new Error("Invalid document");
      const data = await response.json();
      setNotice(`Indexed "${data.document.title}" into ${data.chunksCreated} evidence chunk(s).`);
      await refresh();
    } catch {
      setNotice("Document ingestion failed. Use at least 40 characters of policy text.");
    } finally {
      setLoading(false);
    }
  }

  async function runEvals() {
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/evals/run`, { method: "POST" });
      const data = await response.json();
      setEvalResult(data);
      await refresh();
    } catch {
      setNotice("Could not run evals against the CounselGrid API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="appShell">
      <aside className="rail">
        <div className="railBrand">
          <ShieldCheck size={22} />
          <div>
            <strong>CounselGrid</strong>
            <span>policy intelligence</span>
          </div>
        </div>
        <nav aria-label="Workspace navigation">
          <a href="#query"><Search size={17} /> Query</a>
          <a href="#evidence"><BadgeCheck size={17} /> Evidence</a>
          <a href="#evals"><TestTube2 size={17} /> Evals</a>
          <a href="#corpus"><Library size={17} /> Corpus</a>
        </nav>
        <div className="railStatus">
          <span>environment</span>
          <strong>local MVP</strong>
          <small>API {API_URL.replace("http://", "")}</small>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Compliance search cockpit</p>
            <h1>Grounded answers with citations, confidence, and evals.</h1>
          </div>
          <div className="topActions">
            <span><LockKeyhole size={15} /> audit-ready path</span>
            <span><BrainCircuit size={15} /> RAG MVP</span>
          </div>
        </header>

        <section className="metricsGrid">
          <Metric icon={BookOpenText} label="Documents" value={metrics?.documents ?? 0} />
          <Metric icon={BrainCircuit} label="Evidence chunks" value={metrics?.chunks ?? 0} />
          <Metric icon={Activity} label="Queries" value={metrics?.totalQueries ?? 0} />
          <Metric icon={Gauge} label="Avg confidence" value={metrics?.avgConfidence ?? 0} />
        </section>

        {notice && <p className="notice">{notice}</p>}

        <section className="commandGrid" id="query">
          <form className="queryPanel panel" onSubmit={ask}>
            <div className="panelHeader">
              <div>
                <p className="eyebrow">Ask</p>
                <h2>Policy question</h2>
              </div>
              <Search size={22} />
            </div>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={5}
              aria-label="Question"
            />
            <button type="submit" disabled={loading}>
              {loading ? "Running retrieval..." : "Generate cited answer"}
            </button>
          </form>

          <article className="answerPanel panel">
            <div className="answerTop">
              <div>
                <p className="eyebrow">Answer</p>
                <h2>{confidenceLabel}</h2>
              </div>
              <strong>{answer ? Math.round(answer.confidence * 100) : 0}%</strong>
            </div>
            <p className="answerText">{answer?.answer ?? "Ask a policy question to inspect grounded output."}</p>
            <div className="answerMetrics">
              <span>{answer?.metrics.latencyMs ?? 0} ms</span>
              <span>{answer?.metrics.retrievedChunks ?? 0} chunks</span>
              <span>{answer?.metrics.estimatedTokens ?? 0} tokens</span>
              <span>${answer?.metrics.estimatedCostUsd ?? 0}</span>
            </div>
          </article>
        </section>

        <section className="lowerGrid">
          <article className="panel citationsPanel" id="evidence">
            <div className="panelHeader">
              <div>
                <p className="eyebrow">Evidence</p>
                <h2>Retrieved citations</h2>
              </div>
              <BadgeCheck size={22} />
            </div>
            <div className="citationList">
              {(answer?.citations ?? []).map((citation) => (
                <div className="citation" key={citation.chunkId}>
                  <div className="citationTitle">
                    <strong>{citation.documentTitle}</strong>
                    <span>{citation.source}</span>
                  </div>
                  <p>{citation.excerpt}</p>
                  <small>retrieval score {citation.score}</small>
                </div>
              ))}
              {!answer?.citations.length && <p className="muted">No evidence retrieved yet.</p>}
            </div>
          </article>

          <article className="panel evalPanel" id="evals">
            <div className="panelHeader">
              <div>
                <p className="eyebrow">Evaluation</p>
                <h2>Source-match suite</h2>
              </div>
              <button className="iconButton" type="button" onClick={runEvals} disabled={loading}>
                <TestTube2 size={18} /> Run
              </button>
            </div>
            <div className="evalScore">
              <strong>{evalResult ? `${Math.round(evalResult.passRate * 100)}%` : "--"}</strong>
              <span>
                {evalResult
                  ? `${evalResult.passed}/${evalResult.total} checks passed`
                  : "Measure whether retrieval finds expected sources."}
              </span>
            </div>
            <div className="evalRows">
              {(evalResult?.results ?? []).map((result) => (
                <div className="evalRow" key={result.question}>
                  <span className={result.passed ? "pass" : "fail"}>
                    {result.passed ? "pass" : "review"}
                  </span>
                  <p>{result.question}</p>
                  <small>
                    expected {result.expectedSource}; top {result.topSource ?? "none"}; confidence{" "}
                    {Math.round(result.confidence * 100)}%
                  </small>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="corpusGrid">
          <form className="panel ingestPanel" onSubmit={ingest}>
            <div className="panelHeader">
              <div>
                <p className="eyebrow">Ingest</p>
                <h2>Add policy text</h2>
              </div>
              <FilePlus2 size={22} />
            </div>
            <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" />
            <input value={source} onChange={(event) => setSource(event.target.value)} aria-label="Source" />
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={7} aria-label="Text" />
            <button type="submit" disabled={loading}>Index document</button>
          </form>

          <article className="panel corpusPanel" id="corpus">
            <div className="panelHeader">
              <div>
                <p className="eyebrow">Corpus</p>
                <h2>Indexed documents</h2>
              </div>
              <Library size={22} />
            </div>
            <div className="documentList">
              {documents.map((document) => (
                <div className="documentRow" key={document.id}>
                  <strong>{document.title}</strong>
                  <span>{document.source}</span>
                  <small>
                    {document.chunks} chunk(s), {document.characters} chars
                  </small>
                </div>
              ))}
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string | number }) {
  return (
    <article className="metric">
      <Icon size={19} />
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

