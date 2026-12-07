import { chatCompletion } from "./openai";
import { RetrievedChunk } from "./retrieval";
import { shouldRefuse } from "./guardrails";

const SYSTEM_PROMPT = `You are a helpful assistant that answers questions strictly based on the provided document excerpts.
Rules:
- Only use information present in the CONTEXT.
- If the context does not contain enough information to answer, say exactly: "I could not find sufficient information in the uploaded documents to answer this question."
- Cite sources using [chunk N] where N is the 1-based index of the excerpt.
- Do not invent facts, citations, or document names.
- Be concise and accurate.`;

export async function generateAnswer(
  query: string,
  chunks: RetrievedChunk[]
): Promise<{ answer: string; citations: { index: number; content: string; similarity: number; document_id: string }[]; refused: boolean }> {
  if (shouldRefuse(chunks)) {
    return {
      answer: "I could not find sufficient information in the uploaded documents to answer this question.",
      citations: [],
      refused: true,
    };
  }

  const context = chunks
    .map((c, i) => `[chunk ${i + 1}] (similarity: ${c.similarity.toFixed(3)})\n${c.content}`)
    .join("\n\n---\n\n");

  const completion = await chatCompletion([
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `CONTEXT:\n${context}\n\nQUESTION: ${query}\n\nAnswer based only on the context. Include [chunk N] citations.`,
    },
  ]);

  const answer = completion.choices[0]?.message?.content?.trim() || "No response generated.";

  const citations = chunks.map((c, i) => ({
    index: i + 1,
    content: c.content.slice(0, 300) + (c.content.length > 300 ? "..." : ""),
    similarity: c.similarity,
    document_id: c.document_id,
  }));

  return { answer, citations, refused: false };
}
