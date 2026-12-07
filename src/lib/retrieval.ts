import { embedQuery } from "./openai";
import { getServiceClient } from "./supabase";
import { config } from "./config";

export interface RetrievedChunk {
  id: string;
  document_id: string;
  content: string;
  metadata: Record<string, any>;
  similarity: number;
}

export async function retrieve(
  query: string,
  topK = config.topK,
  threshold = config.similarityThreshold
): Promise<RetrievedChunk[]> {
  const embedding = await embedQuery(query);
  const supabase = getServiceClient();

  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: embedding,
    match_threshold: threshold,
    match_count: topK,
  });

  if (error) throw new Error(`Retrieval failed: ${error.message}`);
  return (data || []) as RetrievedChunk[];
}
