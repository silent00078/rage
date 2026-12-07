import crypto from "crypto";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import { chunkText } from "./chunking";
import { embedTexts } from "./openai";
import { getServiceClient } from "./supabase";
import { config } from "./config";

export async function extractText(file: Buffer, filename: string, contentType?: string): Promise<string> {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf") || contentType === "application/pdf") {
    const data = await pdf(file);
    return data.text || "";
  }
  if (lower.endsWith(".docx") || contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer: file });
    return result.value || "";
  }
  if (lower.endsWith(".txt") || lower.endsWith(".md") || contentType?.startsWith("text/")) {
    return file.toString("utf-8");
  }
  throw new Error(`Unsupported file type: ${filename}. Supported: PDF, DOCX, TXT, MD`);
}

export function fileHash(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export async function ingestDocument(
  buffer: Buffer,
  filename: string,
  contentType?: string
): Promise<{ documentId: string; numChunks: number; skipped?: boolean }> {
  const supabase = getServiceClient();
  const hash = fileHash(buffer);

  // Deduplicate
  const { data: existing } = await supabase
    .from("documents")
    .select("id, num_chunks")
    .eq("file_hash", hash)
    .maybeSingle();

  if (existing) {
    return { documentId: existing.id, numChunks: existing.num_chunks, skipped: true };
  }

  const text = await extractText(buffer, filename, contentType);
  if (!text || text.trim().length < 20) {
    throw new Error("No extractable text found in document");
  }

  const chunks = chunkText(text);
  if (chunks.length === 0) throw new Error("Chunking produced no chunks");

  // Insert document
  const { data: doc, error: docErr } = await supabase
    .from("documents")
    .insert({
      filename,
      file_hash: hash,
      content_type: contentType || null,
      size_bytes: buffer.length,
      num_chunks: chunks.length,
    })
    .select("id")
    .single();

  if (docErr || !doc) throw new Error(docErr?.message || "Failed to insert document");

  // Embed in batches
  const batchSize = 20;
  const embeddings: number[][] = [];
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const emb = await embedTexts(batch);
    embeddings.push(...emb);
  }

  const rows = chunks.map((content, idx) => ({
    document_id: doc.id,
    chunk_index: idx,
    content,
    embedding: embeddings[idx],
    metadata: { filename, chunk_index: idx },
  }));

  // Insert chunks
  const { error: chunkErr } = await supabase.from("chunks").insert(rows);
  if (chunkErr) {
    // cleanup
    await supabase.from("documents").delete().eq("id", doc.id);
    throw new Error(`Failed to insert chunks: ${chunkErr.message}`);
  }

  return { documentId: doc.id, numChunks: chunks.length };
}

export async function deleteDocument(documentId: string): Promise<void> {
  const supabase = getServiceClient();
  const { error } = await supabase.from("documents").delete().eq("id", documentId);
  if (error) throw new Error(error.message);
}

export async function listDocuments() {
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, filename, num_chunks, size_bytes, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}
