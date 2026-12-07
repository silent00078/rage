"use client";

import { useState, useEffect, useCallback } from "react";

interface Doc {
  id: string;
  filename: string;
  num_chunks: number;
  size_bytes: number;
  created_at: string;
}

interface Citation {
  index: number;
  content: string;
  similarity: number;
  document_id: string;
}

export default function Home() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [retrieved, setRetrieved] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refused, setRefused] = useState(false);

  const loadDocs = useCallback(async () => {
    try {
      const res = await fetch("/api/documents");
      const data = await res.json();
      if (data.documents) setDocs(data.documents);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/documents", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      await loadDocs();
      alert(data.message || "Uploaded");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this document and its chunks?")) return;
    try {
      const res = await fetch(`/api/documents?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error);
      }
      await loadDocs();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setAnswer("");
    setCitations([]);
    setRetrieved([]);
    setRefused(false);
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Query failed");
      setAnswer(data.answer);
      setCitations(data.citations || []);
      setRetrieved(data.retrieved || []);
      setRefused(!!data.refused);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <header className="mb-10 text-center">
        <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-sky-400 to-cyan-300 bg-clip-text text-transparent">
          Production RAG Service
        </h1>
        <p className="mt-2 text-slate-400">
          Upload PDFs / DOCX · Ask questions · Get grounded answers with citations
        </p>
      </header>

      {error && (
        <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-200">
          {error}
        </div>
      )}

      <section className="grid gap-8 md:grid-cols-2">
        {/* Upload & Docs */}
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/50 p-6 shadow-xl backdrop-blur">
          <h2 className="text-lg font-semibold text-sky-300 mb-4">Documents</h2>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-600 bg-slate-900/40 px-6 py-10 transition hover:border-sky-500/50">
            <span className="text-slate-300">{uploading ? "Uploading…" : "Click or drop PDF / DOCX / TXT"}</span>
            <input type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>

          <ul className="mt-6 space-y-2 max-h-64 overflow-y-auto">
            {docs.length === 0 && <li className="text-slate-500 text-sm">No documents yet</li>}
            {docs.map((d) => (
              <li key={d.id} className="flex items-center justify-between rounded-lg bg-slate-900/60 px-3 py-2 text-sm">
                <div>
                  <div className="font-medium truncate max-w-[200px]">{d.filename}</div>
                  <div className="text-slate-500 text-xs">{d.num_chunks} chunks · {(d.size_bytes / 1024).toFixed(1)} KB</div>
                </div>
                <button onClick={() => handleDelete(d.id)} className="text-red-400 hover:text-red-300 text-xs">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Q&A */}
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/50 p-6 shadow-xl backdrop-blur">
          <h2 className="text-lg font-semibold text-sky-300 mb-4">Ask a Question</h2>
          <form onSubmit={handleAsk} className="space-y-3">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What does the document say about…?"
              rows={4}
              className="w-full rounded-xl border border-slate-600 bg-slate-900/60 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="w-full rounded-xl bg-sky-500 px-4 py-3 font-medium text-slate-900 transition hover:bg-sky-400 disabled:opacity-50"
            >
              {loading ? "Thinking…" : "Get Answer"}
            </button>
          </form>

          {answer && (
            <div className="mt-6 space-y-4">
              <div className={`rounded-xl p-4 ${refused ? "bg-amber-500/10 border border-amber-500/30" : "bg-slate-900/60"}`}>
                <h3 className="text-sm font-medium text-slate-400 mb-1">Answer</h3>
                <p className="whitespace-pre-wrap text-slate-100">{answer}</p>
              </div>

              {citations.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-slate-400 mb-2">Citations & Retrieved Chunks</h3>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {citations.map((c) => (
                      <div key={c.index} className="rounded-lg border border-slate-700 bg-slate-900/40 p-3 text-sm">
                        <div className="flex justify-between text-xs text-slate-400 mb-1">
                          <span>[{c.index}] similarity: {c.similarity.toFixed(3)}</span>
                        </div>
                        <p className="text-slate-300">{c.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <footer className="mt-12 text-center text-xs text-slate-500">
        Production RAG · Next.js + Supabase pgvector + OpenAI · FastAPI-style layered design
      </footer>
    </main>
  );
}
