import { NextRequest, NextResponse } from "next/server";
import { ingestDocument, listDocuments, deleteDocument } from "@/lib/ingestion";
import { assertConfig } from "@/lib/config";

export async function GET() {
  try {
    assertConfig();
    const docs = await listDocuments();
    return NextResponse.json({ documents: docs });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    assertConfig();
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await ingestDocument(buffer, file.name, file.type);

    return NextResponse.json(
      {
        document_id: result.documentId,
        num_chunks: result.numChunks,
        skipped_duplicate: !!result.skipped,
        message: result.skipped ? "Document already exists (deduplicated)" : "Ingested successfully",
      },
      { status: result.skipped ? 200 : 201 }
    );
  } catch (e: any) {
    const msg = e.message || "Ingestion failed";
    const status = msg.includes("Unsupported") ? 415 : msg.includes("No extractable") ? 422 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertConfig();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await deleteDocument(id);
    return new NextResponse(null, { status: 204 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
