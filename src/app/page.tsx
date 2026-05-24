"use client";

import { useState, useRef } from "react";
import type { PRInfo } from "@/lib/github";
import type { ReviewResult } from "@/lib/groq";
import ScoreCard from "@/components/ScoreCard";
import ReviewDisplay from "@/components/ReviewDisplay";
import ExportButtons from "@/components/ExportButtons";

type Status = "idle" | "loading" | "done" | "error";

const EXAMPLE_PRS = [
  "https://github.com/vercel/vercel/pull/16410",
  "https://github.com/facebook/react/pull/33000",
  "https://github.com/freeCodeCamp/freeCodeCamp/pull/58745",
];

const STEPS = [
  { label: "Fetching PR diff from GitHub", icon: "⟳" },
  { label: "Running AI analysis", icon: "⟳" },
  { label: "Generating structured report", icon: "⟳" },
];

const FEATURES = [
  {
    icon: "⬡",
    title: "Line-by-line Analysis",
    desc: "Every changed line reviewed for bugs, security vulnerabilities, and performance issues.",
  },
  {
    icon: "◈",
    title: "Scored & Graded",
    desc: "Readability, complexity, risk, and overall quality scored 1–10 with clear reasoning.",
  },
  {
    icon: "◎",
    title: "Actionable Fixes",
    desc: "Every issue comes with an explanation of the impact and an exact code fix to apply.",
  },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ pr: PRInfo; review: ReviewResult } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const handleReview = async () => {
    if (!url.trim()) return;
    setStatus("loading");
    setStep(0);
    setError("");
    setResult(null);

    const stepTimer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2500);

    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prUrl: url.trim() }),
      });

      clearInterval(stepTimer);
      const data = await res.json() as { pr: PRInfo; review: ReviewResult; error?: string };

      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        setStatus("error");
        return;
      }

      setResult(data);
      setStatus("done");
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    } catch {
      clearInterval(stepTimer);
      setError("Failed to connect to the server. Please try again.");
      setStatus("error");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleReview();
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">

      {/* Header */}
      <header className="border-b border-gray-800/80 bg-gray-950/90 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              CR
            </div>
            <span className="font-semibold text-white tracking-tight">
              CodeReview<span className="text-indigo-400">AI</span>
            </span>
          </div>
          <nav className="hidden sm:flex items-center gap-5 text-xs text-gray-500">
            <span>Bugs &amp; Security</span>
            <span>·</span>
            <span>Performance</span>
            <span>·</span>
            <span>Export Reports</span>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="hero-pattern border-b border-gray-800/60">
        <div className="max-w-5xl mx-auto px-5 pt-16 pb-14 flex flex-col items-center text-center gap-5">
          <div className="inline-flex items-center gap-2 text-xs bg-indigo-950/70 border border-indigo-800/60 rounded-full px-3.5 py-1.5 text-indigo-300 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            AI-powered · Works on any public or private GitHub PR
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight max-w-2xl">
            Code reviews like a<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400">
              senior engineer
            </span>
          </h1>
          <p className="text-gray-400 text-base max-w-lg leading-relaxed">
            Paste any GitHub PR URL and get a thorough review in seconds — line-by-line feedback, risk scoring, and export-ready reports.
          </p>

          {/* Input */}
          <div className="w-full max-w-2xl mt-2">
            <div className="bg-gray-900/80 border border-gray-700 rounded-2xl p-4 shadow-2xl shadow-black/40">
              <div className="flex gap-2 flex-col sm:flex-row">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="https://github.com/owner/repo/pull/123"
                  disabled={status === "loading"}
                  className="flex-1 bg-gray-800/80 border border-gray-600/80 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 disabled:opacity-50 transition-all"
                />
                <button
                  onClick={handleReview}
                  disabled={status === "loading" || !url.trim()}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:bg-indigo-900/60 disabled:cursor-not-allowed rounded-xl text-sm font-semibold text-white transition-all whitespace-nowrap"
                >
                  {status === "loading" ? "Reviewing…" : "Review PR →"}
                </button>
              </div>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <span className="text-xs text-gray-600">Examples:</span>
                {EXAMPLE_PRS.map((pr) => {
                  const num = pr.match(/\/pull\/(\d+)/)?.[1];
                  const repo = pr.match(/github\.com\/([^/]+\/[^/]+)/)?.[1];
                  return (
                    <button
                      key={pr}
                      onClick={() => setUrl(pr)}
                      className="text-xs text-gray-500 hover:text-indigo-400 transition-colors"
                    >
                      {repo}#{num}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features row */}
      {status === "idle" && (
        <section className="border-b border-gray-800/60 bg-gray-950">
          <div className="max-w-5xl mx-auto px-5 py-10 grid sm:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-3">
                <span className="text-indigo-400 text-xl shrink-0 mt-0.5">{f.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-gray-200 mb-1">{f.title}</p>
                  <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <main className="max-w-5xl mx-auto px-5 py-10 flex flex-col gap-8">

        {/* Loading */}
        {status === "loading" && (
          <div className="flex flex-col items-center gap-8 py-16">
            <div className="relative">
              <div className="w-14 h-14 border-2 border-gray-700 rounded-full" />
              <div className="w-14 h-14 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin absolute inset-0" />
            </div>
            <div className="flex flex-col gap-3 w-full max-w-xs">
              {STEPS.map((s, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 text-sm transition-all duration-500 ${
                    i === step
                      ? "text-white"
                      : i < step
                      ? "text-emerald-400"
                      : "text-gray-700"
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs shrink-0 ${
                    i < step
                      ? "bg-emerald-500/20 text-emerald-400"
                      : i === step
                      ? "bg-indigo-500/20 text-indigo-400"
                      : "bg-gray-800 text-gray-600"
                  }`}>
                    {i < step ? "✓" : i === step ? "·" : "·"}
                  </span>
                  {s.label}
                  {i === step && (
                    <span className="flex gap-0.5 ml-auto">
                      <span className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {status === "error" && (
          <div className="bg-red-950/30 border border-red-800/50 rounded-xl p-4 flex gap-3">
            <span className="text-red-400 shrink-0 text-sm font-bold mt-0.5">✕</span>
            <div>
              <p className="text-sm font-semibold text-red-300 mb-0.5">Review failed</p>
              <p className="text-sm text-red-400/80">{error}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {status === "done" && result && (
          <div ref={resultRef} className="flex flex-col gap-7">

            {/* PR header card */}
            <div className="bg-gray-900/50 border border-gray-700/70 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-white leading-snug mb-2">{result.pr.title}</h2>
                  <div className="flex items-center gap-3 text-sm flex-wrap">
                    <span className="text-gray-500">
                      by <span className="text-gray-300 font-medium">{result.pr.author}</span>
                    </span>
                    <span className="text-gray-700">|</span>
                    <code className="text-xs bg-gray-800 border border-gray-700 px-2 py-0.5 rounded-md text-gray-400">
                      {result.pr.headBranch} → {result.pr.baseBranch}
                    </code>
                    <span className="text-emerald-400 font-medium">+{result.pr.totalAdditions}</span>
                    <span className="text-red-400 font-medium">−{result.pr.totalDeletions}</span>
                    <span className="text-gray-600">{result.pr.files.length} files</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-indigo-400 hover:text-indigo-300 border border-indigo-800/50 hover:border-indigo-600/50 bg-indigo-950/30 px-3 py-1.5 rounded-lg transition-all"
                  >
                    View on GitHub ↗
                  </a>
                  <ExportButtons pr={result.pr} review={result.review} />
                </div>
              </div>
            </div>

            {/* Divider label */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-800" />
              <span className="text-xs text-gray-600 uppercase tracking-widest font-medium">Analysis</span>
              <div className="flex-1 h-px bg-gray-800" />
            </div>

            <ScoreCard scores={result.review.scores} />

            <ReviewDisplay review={result.review} />
          </div>
        )}
      </main>

      <footer className="border-t border-gray-800/60 mt-16 py-5">
        <div className="max-w-5xl mx-auto px-5 flex items-center justify-between text-xs text-gray-700">
          <span>CodeReviewAI</span>
          <span>Built with Next.js · Octokit</span>
        </div>
      </footer>
    </div>
  );
}
