"use client";

import type { PRScores } from "@/lib/groq";

interface ScoreCardProps {
  scores: PRScores;
}

interface ScoreItem {
  label: string;
  icon: string;
  value: number;
  description: string;
  hint: string;
  invert?: boolean;
}

function getEffective(value: number, invert: boolean): number {
  return invert ? 11 - value : value;
}

function getTextColor(effective: number): string {
  if (effective >= 8) return "text-emerald-400";
  if (effective >= 5) return "text-amber-400";
  return "text-red-400";
}

function getBarColor(effective: number): string {
  if (effective >= 8) return "bg-emerald-400";
  if (effective >= 5) return "bg-amber-400";
  return "bg-red-400";
}

function getLabel(effective: number, invert: boolean, label: string): string {
  if (label === "Complexity") {
    if (effective >= 8) return "Simple";
    if (effective >= 5) return "Moderate";
    return "Complex";
  }
  if (label === "Risk Level") {
    if (effective >= 8) return "Low Risk";
    if (effective >= 5) return "Medium Risk";
    return "High Risk";
  }
  if (effective >= 8) return "Excellent";
  if (effective >= 5) return "Fair";
  return "Needs Work";
}

function ScoreMeter({ item }: { item: ScoreItem }) {
  const effective = getEffective(item.value, item.invert ?? false);
  const textColor = getTextColor(effective);
  const barColor = getBarColor(effective);
  const qualLabel = getLabel(effective, item.invert ?? false, item.label);
  const pct = (item.value / 10) * 100;

  return (
    <div className="bg-gray-900/70 border border-gray-700/80 rounded-2xl p-5 flex flex-col gap-3 hover:border-gray-600/80 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-lg">{item.icon}</span>
          <div>
            <p className="text-sm font-semibold text-gray-200">{item.label}</p>
            <p className="text-xs text-gray-500">{item.description}</p>
          </div>
        </div>
        <div className="text-right shrink-0 ml-2">
          <span className={`text-2xl font-bold tabular-nums ${textColor}`}>{item.value}</span>
          <span className="text-xs text-gray-600">/10</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="w-full bg-gray-800 rounded-full h-1.5">
          <div
            className={`${barColor} h-1.5 rounded-full transition-all duration-700`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-600">{item.hint}</p>
          <span className={`text-xs font-semibold ${textColor}`}>{qualLabel}</span>
        </div>
      </div>
    </div>
  );
}

export default function ScoreCard({ scores }: ScoreCardProps) {
  const items: ScoreItem[] = [
    {
      label: "Overall Quality",
      icon: "◈",
      value: scores.overall,
      description: "Holistic PR score",
      hint: "10 = ship immediately",
    },
    {
      label: "Readability",
      icon: "◎",
      value: scores.readability,
      description: "Clarity & naming",
      hint: "10 = self-documenting",
    },
    {
      label: "Complexity",
      icon: "⬡",
      value: scores.complexity,
      description: "Cognitive load",
      hint: "Lower is better",
      invert: true,
    },
    {
      label: "Risk Level",
      icon: "⬟",
      value: scores.risk,
      description: "Merge safety",
      hint: "Lower is safer",
      invert: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <ScoreMeter key={item.label} item={item} />
      ))}
    </div>
  );
}
