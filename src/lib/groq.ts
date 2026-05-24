import Groq from "groq-sdk";
import type { PRInfo } from "./github";

export interface LineComment {
  line: string;
  issue: string;
  fix: string;
  correctedCode: string;
  impact: string;
  severity: "critical" | "warning" | "suggestion";
  category: "bug" | "security" | "performance" | "style" | "logic";
}

export interface FileReview {
  filename: string;
  language: string;
  summary: string;
  comments: LineComment[];
}

export interface PRScores {
  readability: number;
  complexity: number;
  risk: number;
  overall: number;
}

export interface ReviewResult {
  summary: string;
  verdict: "approve" | "request-changes" | "discuss";
  recommendation: string;
  scores: PRScores;
  fileReviews: FileReview[];
  topIssues: string[];
  positives: string[];
}

const SYSTEM_PROMPT = `You are a Staff Engineer at a top-tier tech company conducting a formal code review.

Your reviews are:
- Precise: reference exact lines of code, not vague descriptions
- Educational: explain WHY something is a problem, not just that it is
- Actionable: every issue comes with a concrete fix
- Balanced: acknowledge what's done well alongside what needs improvement

Categories you review for:
- Bugs: logic errors, off-by-one, null dereferences, unhandled edge cases
- Security: injection, auth bypasses, exposed secrets, unsafe deserialization, OWASP Top 10
- Performance: unnecessary re-renders, N+1 queries, missing indexes, memory leaks
- Style: naming, dead code, over-engineering, missing abstractions
- Logic: incorrect business logic, wrong assumptions, race conditions

Scoring rubric (1-10):
- Readability: 10 = self-documenting, clear names, no cognitive load
- Complexity: 1 = simple/flat, 10 = deeply nested, many moving parts (lower is better)
- Risk: 1 = safe cosmetic change, 10 = touches core auth/data/payments (lower is better)
- Overall: 10 = ship it immediately, 1 = significant rework needed

Verdict rules:
- "approve": no critical/blocking issues; minor suggestions only
- "request-changes": has at least one critical bug, security issue, or breaking logic error
- "discuss": no critical bugs but has architectural concerns, performance tradeoffs, or design questions worth aligning on first

Always respond with valid JSON only — no markdown, no backticks, no explanation outside the JSON.`;

function buildUserPrompt(pr: PRInfo): string {
  const diffs = pr.files
    .slice(0, 15)
    .map(
      (f) =>
        `### File: ${f.filename} (${f.language})\nStatus: ${f.status} | +${f.additions} -${f.deletions}\n\`\`\`diff\n${(f.patch ?? "").slice(0, 3000)}\n\`\`\``
    )
    .join("\n\n");

  return `Review this pull request thoroughly and return ONLY a JSON object.

--- PR METADATA ---
Title: ${pr.title}
Author: ${pr.author}
Branch: ${pr.headBranch} → ${pr.baseBranch}
Total changes: +${pr.totalAdditions} additions, -${pr.totalDeletions} deletions across ${pr.files.length} files
Description: ${pr.description.slice(0, 600) || "No description provided."}

--- DIFF ---
${diffs}

--- REQUIRED JSON SCHEMA ---
{
  "summary": "3-4 sentence executive summary: what this PR does, its quality, and the most important concern",
  "verdict": "approve | request-changes | discuss",
  "recommendation": "1-2 sentence direct recommendation to the author — what they should do next and why",
  "scores": {
    "readability": <integer 1-10>,
    "complexity": <integer 1-10, 10=most complex>,
    "risk": <integer 1-10, 10=most risky>,
    "overall": <integer 1-10, 10=excellent>
  },
  "fileReviews": [
    {
      "filename": "exact path from diff",
      "language": "language name",
      "summary": "one sentence: what this file does and its overall quality",
      "comments": [
        {
          "line": "short exact code snippet from the diff (max 80 chars)",
          "issue": "clear explanation of what is wrong and why it is a problem",
          "fix": "one or two sentences describing what to change and why this approach is correct",
          "correctedCode": "the complete ready-to-paste replacement code — properly indented, syntactically valid, covering only the lines that need to change. No explanations, no comments, just the corrected code the developer can copy directly into their file.",
          "impact": "what breaks or degrades if this is left unfixed",
          "severity": "critical | warning | suggestion",
          "category": "bug | security | performance | style | logic"
        }
      ]
    }
  ],
  "topIssues": ["concise issue 1", "concise issue 2", "concise issue 3"],
  "positives": ["specific positive 1", "specific positive 2"]
}`;
}

export async function reviewPR(pr: PRInfo): Promise<ReviewResult> {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(pr) },
    ],
    temperature: 0.2,
    max_tokens: 6000,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as ReviewResult;

  const s = parsed.scores ?? {};
  parsed.scores = {
    readability: Math.min(10, Math.max(1, Math.round(s.readability ?? 5))),
    complexity: Math.min(10, Math.max(1, Math.round(s.complexity ?? 5))),
    risk: Math.min(10, Math.max(1, Math.round(s.risk ?? 5))),
    overall: Math.min(10, Math.max(1, Math.round(s.overall ?? 5))),
  };

  if (!["approve", "request-changes", "discuss"].includes(parsed.verdict)) {
    parsed.verdict = "discuss";
  }

  return parsed;
}
