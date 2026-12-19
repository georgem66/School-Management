import { NextResponse } from "next/server";
import { getBackendMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    mode: getBackendMode(),
    time: new Date().toISOString(),
  });
}
