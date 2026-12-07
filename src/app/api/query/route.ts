import { NextRequest, NextResponse } from "next/server";
import { retrieve } from "@/lib/retrieval";
import { generateAnswer } from "@/lib/generation";
import { checkInput } from "@/lib/guardrails";
import { assertConfig, config } from "@/lib/config";

export async function POST(req: NextRequest) {
  try {
    assertConfig();
    const body = await req.json();
    const query = (body.query || body.question || "").toString();

    const inputCheck = checkInput(query);
    if (!inputCheck.ok) {
      return NextResponse.json({ error: inputCheck.reason }, { status: 400 });
    }

    const topK = body.top_k ?? config.topK;
    const threshold = body.threshold ?? config.similarityThreshold;

    const chunks = await retrieve(query, topK, threshold);
    const { answer, citations, refused } = await generateAnswer(query, chunks);

    return NextResponse.json({
      answer,
      refused,
      num_chunks_retrieved: chunks.length,
      citations,
      retrieved: chunks.map((c) => ({
        id: c.id,
        document_id: c.document_id,
        similarity: c.similarity,
        preview: c.content.slice(0, 200),
      })),
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message || "Query failed" }, { status: 500 });
  }
}
