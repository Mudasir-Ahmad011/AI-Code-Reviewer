"use client";

import type { FileReview, LineComment, ReviewResult } from "@/lib/groq";
import { useState, useCallback } from "react";

const SEVERITY_CONFIG = {
  critical: {
    border: "border-red-500/50",
    bg: "bg-red-950/30",
    dot: "bg-red-400",
    text: "text-red-300",
    label: "bg-red-500/20 text-red-300 border border-red-500/30",
  },
  warning: {
    border: "border-yellow-500/50",
    bg: "bg-yellow-950/20",
    dot: "bg-yellow-400",
    text: "text-yellow-300",
    label: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30",
  },
  suggestion: {
    border: "border-blue-500/40",
    bg: "bg-blue-950/20",
    dot: "bg-blue-400",
    text: "text-blue-300",
    label: "bg-blue-500/20 text-blue-300 border border-blue-500/30",
  },
};

const CATEGORY_CONFIG: Record<string, { bg: string; text: string; icon: string }> = {
  bug:         { bg: "bg-red-900/40",    text: "text-red-300",    icon: "⚠" },
  security:    { bg: "bg-orange-900/40", text: "text-orange-300", icon: "⛨" },
  performance: { bg: "bg-purple-900/40", text: "text-purple-300", icon: "⚡" },
  style:       { bg: "bg-gray-700/60",   text: "text-gray-300",   icon: "◈" },
  logic:       { bg: "bg-indigo-900/40", text: "text-indigo-300", icon: "◇" },
};

const VERDICT_CONFIG = {
  approve: {
    icon: "✓",
    label: "Approved",
    bg: "bg-emerald-950/40 border-emerald-600/40",
    iconBg: "bg-emerald-500/20 text-emerald-400",
    text: "text-emerald-300",
  },
  "request-changes": {
    icon: "✕",
    label: "Changes Requested",
    bg: "bg-red-950/40 border-red-600/40",
    iconBg: "bg-red-500/20 text-red-400",
    text: "text-red-300",
  },
  discuss: {
    icon: "◆",
    label: "Needs Discussion",
    bg: "bg-amber-950/40 border-amber-600/40",
    iconBg: "bg-amber-500/20 text-amber-400",
    text: "text-amber-300",
  },
};

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback for older browsers
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [code]);

  return (
    <button
      onClick={handleCopy}
      className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md transition-all duration-200 ${
        copied
          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
          : "bg-gray-700/60 text-gray-400 border border-gray-600/50 hover:bg-gray-600/60 hover:text-gray-200"
      }`}
    >
      {copied ? (
        <><span>✓</span> Copied!</>
      ) : (
        <><span>⎘</span> Copy</>
      )}
    </button>
  );
}

function CorrectedCodeBlock({ original, corrected }: { original: string; corrected: string }) {
  return (
    <div className="rounded-xl overflow-hidden border border-gray-700/60 text-sm font-mono">
      {/* Before */}
      <div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-red-950/40 border-b border-red-900/40">
          <span className="w-2 h-2 rounded-full bg-red-500/70" />
          <span className="text-xs font-semibold text-red-400 uppercase tracking-wide">Before</span>
        </div>
        <div className="bg-red-950/20 px-4 py-3 overflow-x-auto">
          <code className="text-red-300/80 whitespace-pre-wrap break-words leading-relaxed">
            {original}
          </code>
        </div>
      </div>

      {/* After */}
      <div className="border-t border-gray-700/40">
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-emerald-950/40 border-b border-emerald-900/40">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500/70" />
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">Corrected Code</span>
          </div>
          <CopyButton code={corrected} />
        </div>
        <div className="bg-emerald-950/15 px-4 py-3 overflow-x-auto">
          <code className="text-emerald-200 whitespace-pre-wrap break-words leading-relaxed">
            {corrected}
          </code>
        </div>
      </div>
    </div>
  );
}

function Comment({ comment }: { comment: LineComment }) {
  const severity = SEVERITY_CONFIG[comment.severity] ?? SEVERITY_CONFIG.suggestion;
  const category = CATEGORY_CONFIG[comment.category] ?? CATEGORY_CONFIG.style;

  return (
    <div className={`border rounded-xl overflow-hidden ${severity.border} ${severity.bg}`}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 flex-wrap">
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${severity.dot}`} />
        <span className={`text-xs font-semibold uppercase tracking-wide ${severity.text}`}>
          {comment.severity}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${category.bg} ${category.text}`}>
          {category.icon} {comment.category}
        </span>
      </div>

      {/* Body */}
      <div className="px-4 py-3.5 flex flex-col gap-4">

        {/* Issue */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">Issue</p>
          <p className="text-sm text-gray-200 leading-relaxed">{comment.issue}</p>
        </div>

        {/* Fix explanation */}
        {comment.fix && (
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5">How to fix</p>
            <p className="text-sm text-gray-300 leading-relaxed">{comment.fix}</p>
          </div>
        )}

        {/* Corrected code — before/after diff with copy button */}
        {comment.correctedCode && (
          <CorrectedCodeBlock original={comment.line} corrected={comment.correctedCode} />
        )}

        {/* Impact */}
        {comment.impact && (
          <div className="flex gap-2.5 items-start pt-0.5 border-t border-white/5">
            <span className="text-xs font-semibold text-gray-600 uppercase tracking-widest shrink-0 mt-0.5">
              Impact
            </span>
            <p className="text-xs text-gray-500 leading-relaxed">{comment.impact}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FileReviewCard({ file }: { file: FileReview }) {
  const [expanded, setExpanded] = useState(true);
  const criticalCount = file.comments.filter((c) => c.severity === "critical").length;
  const warningCount  = file.comments.filter((c) => c.severity === "warning").length;

  return (
    <div className="bg-gray-900/60 border border-gray-700/70 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-800/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-gray-500 text-xs">{expanded ? "▾" : "▸"}</span>
          <code className="text-sm font-mono text-indigo-300 truncate">{file.filename}</code>
          <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded shrink-0">{file.language}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-3">
          {criticalCount > 0 && (
            <span className="text-xs bg-red-900/50 text-red-300 border border-red-800/50 px-2 py-0.5 rounded-full">
              {criticalCount} critical
            </span>
          )}
          {warningCount > 0 && (
            <span className="text-xs bg-yellow-900/50 text-yellow-300 border border-yellow-800/50 px-2 py-0.5 rounded-full">
              {warningCount} warning
            </span>
          )}
          {file.comments.length === 0 && (
            <span className="text-xs text-emerald-400">Clean</span>
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-700/50 px-4 pb-4 pt-3">
          <p className="text-sm text-gray-400 mb-4 leading-relaxed pl-3 border-l-2 border-gray-600">
            {file.summary}
          </p>
          {file.comments.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-950/20 border border-emerald-800/30 rounded-lg px-3 py-2.5">
              <span>✓</span> No issues found in this file.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {file.comments.map((c, i) => (
                <Comment key={i} comment={c} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface ReviewDisplayProps {
  review: ReviewResult;
}

export default function ReviewDisplay({ review }: ReviewDisplayProps) {
  const verdict = VERDICT_CONFIG[review.verdict] ?? VERDICT_CONFIG.discuss;
  const totalComments = review.fileReviews.reduce((acc, f) => acc + f.comments.length, 0);
  const criticalTotal = review.fileReviews.reduce(
    (acc, f) => acc + f.comments.filter((c) => c.severity === "critical").length, 0
  );

  return (
    <div className="flex flex-col gap-6">

      {/* Verdict Banner */}
      <div className={`border rounded-2xl p-5 ${verdict.bg}`}>
        <div className="flex items-start gap-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 ${verdict.iconBg}`}>
            {verdict.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h3 className={`text-base font-bold ${verdict.text}`}>{verdict.label}</h3>
              <div className="flex gap-2 text-xs">
                {criticalTotal > 0 && (
                  <span className="bg-red-900/50 text-red-300 border border-red-800/50 px-2 py-0.5 rounded-full">
                    {criticalTotal} critical issue{criticalTotal !== 1 ? "s" : ""}
                  </span>
                )}
                <span className="bg-gray-800 text-gray-400 border border-gray-700 px-2 py-0.5 rounded-full">
                  {totalComments} total comment{totalComments !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-300 leading-relaxed">{review.recommendation}</p>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-gray-900/50 border border-gray-700/60 rounded-xl p-5">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Review Summary</h3>
        <p className="text-gray-200 leading-relaxed text-sm">{review.summary}</p>
      </div>

      {/* Top Issues + Positives */}
      <div className="grid md:grid-cols-2 gap-4">
        {review.topIssues?.length > 0 && (
          <div className="bg-gray-900/50 border border-red-900/40 rounded-xl p-5">
            <h3 className="text-xs font-semibold text-red-400 uppercase tracking-widest mb-3">Blocking Issues</h3>
            <ul className="flex flex-col gap-2.5">
              {review.topIssues.map((issue, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-gray-300 leading-relaxed">
                  <span className="text-red-500 shrink-0 font-bold mt-0.5">×</span>
                  {issue}
                </li>
              ))}
            </ul>
          </div>
        )}
        {review.positives?.length > 0 && (
          <div className="bg-gray-900/50 border border-emerald-900/40 rounded-xl p-5">
            <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-widest mb-3">Well Done</h3>
            <ul className="flex flex-col gap-2.5">
              {review.positives.map((pos, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-gray-300 leading-relaxed">
                  <span className="text-emerald-400 shrink-0 font-bold mt-0.5">✓</span>
                  {pos}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* File Reviews */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
            File-by-File Review
          </h3>
          <span className="text-xs text-gray-600">{review.fileReviews.length} files analyzed</span>
        </div>
        <div className="flex flex-col gap-3">
          {review.fileReviews.map((file) => (
            <FileReviewCard key={file.filename} file={file} />
          ))}
        </div>
      </div>
    </div>
  );
}
