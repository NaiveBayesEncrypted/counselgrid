import { CounselGridStore } from "./store.js";

export type EvalQuestion = {
  question: string;
  expectedSource: string;
  qualityTarget: string;
};

export const sampleEvalQuestions: EvalQuestion[] = [
  {
    question: "Can employees use public AI tools with customer data?",
    expectedSource: "security-ai-standard.md",
    qualityTarget: "Answer should say sensitive customer data must not be pasted into public AI tools.",
  },
  {
    question: "What approval is required for high-risk automated actions?",
    expectedSource: "security-ai-standard.md",
    qualityTarget: "Answer should mention human approval before execution.",
  },
  {
    question: "How often should incident communication updates happen?",
    expectedSource: "ops-runbook.md",
    qualityTarget: "Answer should mention updates every thirty minutes for severity one incidents.",
  },
  {
    question: "How many days per week can employees work remotely?",
    expectedSource: "hr-policy-v1.md",
    qualityTarget: "Answer should mention up to three days per week with manager approval.",
  },
];

export function runSampleEvals(store: CounselGridStore) {
  const results = sampleEvalQuestions.map((item) => {
    const answer = store.ask(item.question);
    const matchedExpectedSource = answer.citations.some(
      (citation) => citation.source === item.expectedSource,
    );
    const passed = matchedExpectedSource && answer.confidence >= 0.45;

    return {
      ...item,
      passed,
      matchedExpectedSource,
      confidence: answer.confidence,
      topSource: answer.citations[0]?.source ?? null,
      citationCount: answer.citations.length,
    };
  });

  const passed = results.filter((result) => result.passed).length;

  return {
    passed,
    total: results.length,
    passRate: Number((passed / results.length).toFixed(2)),
    results,
  };
}

