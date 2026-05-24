import { Octokit } from "@octokit/rest";

export interface FileDiff {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
  language: string;
}

export interface PRInfo {
  title: string;
  author: string;
  baseBranch: string;
  headBranch: string;
  description: string;
  files: FileDiff[];
  totalAdditions: number;
  totalDeletions: number;
  repoUrl: string;
}

function detectLanguage(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    ts: "TypeScript", tsx: "TypeScript/React", js: "JavaScript",
    jsx: "JavaScript/React", py: "Python", go: "Go", rs: "Rust",
    java: "Java", cs: "C#", cpp: "C++", c: "C", rb: "Ruby",
    php: "PHP", swift: "Swift", kt: "Kotlin", sol: "Solidity",
    sql: "SQL", sh: "Shell", yaml: "YAML", yml: "YAML",
    json: "JSON", md: "Markdown", css: "CSS", html: "HTML",
  };
  return map[ext] ?? (ext.toUpperCase() || "Unknown");
}

export function parsePRUrl(url: string): { owner: string; repo: string; pull_number: number } {
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!match) throw new Error("Invalid GitHub PR URL. Expected format: https://github.com/owner/repo/pull/123");
  return { owner: match[1], repo: match[2], pull_number: parseInt(match[3], 10) };
}

export async function fetchPRData(prUrl: string): Promise<PRInfo> {
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN || undefined });
  const { owner, repo, pull_number } = parsePRUrl(prUrl);

  const [{ data: pr }, { data: rawFiles }] = await Promise.all([
    octokit.pulls.get({ owner, repo, pull_number }),
    octokit.pulls.listFiles({ owner, repo, pull_number, per_page: 30 }),
  ]);

  const files: FileDiff[] = rawFiles
    .filter((f) => f.patch)
    .map((f) => ({
      filename: f.filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
      patch: f.patch,
      language: detectLanguage(f.filename),
    }));

  return {
    title: pr.title,
    author: pr.user?.login ?? "unknown",
    baseBranch: pr.base.ref,
    headBranch: pr.head.ref,
    description: pr.body ?? "",
    files,
    totalAdditions: pr.additions,
    totalDeletions: pr.deletions,
    repoUrl: `https://github.com/${owner}/${repo}`,
  };
}
