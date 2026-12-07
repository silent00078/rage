import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "ok", service: "production-rag-service", ts: new Date().toISOString() });
}
