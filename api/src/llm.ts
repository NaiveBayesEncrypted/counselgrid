import type { Citation } from "./types.js";

export type LlmProvider = "local-grounded";

export function providerName(): LlmProvider {
  return "local-grounded";
}

export function generateGroundedAnswer(question: string, citations: Citation[]) {
  if (citations.length === 0) {
    return "I could not find enough grounded evidence in the indexed documents to answer that confidently.";
  }

  const sources = [...new Set(citations.map((citation) => citation.documentTitle))];
  const strongest = citations[0];
  const sourceText =
    sources.length === 1 ? sources[0] : `${sources.slice(0, -1).join(", ")} and ${sources.at(-1)}`;

  return [
    `Question: ${question}`,
    `Grounded answer: ${strongest.excerpt}`,
    `Source basis: ${sourceText}.`,
    "Review note: this local provider is deterministic; swap it with an external LLM provider after retrieval quality is validated.",
  ].join(" ");
}
