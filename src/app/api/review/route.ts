import { NextRequest, NextResponse } from "next/server";
import { fetchPRData } from "@/lib/github";
import { reviewPR } from "@/lib/groq";

export async function POST(req: NextRequest) {
  try {
    const { prUrl } = await req.json() as { prUrl: string };

    if (!prUrl?.trim()) {
      return NextResponse.json({ error: "PR URL is required" }, { status: 400 });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: "GROQ_API_KEY is not configured" }, { status: 500 });
    }

    const prData = await fetchPRData(prUrl.trim());
    const review = await reviewPR(prData);

    return NextResponse.json({ pr: prData, review });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    const status = message.includes("Invalid GitHub") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
