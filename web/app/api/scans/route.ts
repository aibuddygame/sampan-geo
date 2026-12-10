import { NextResponse } from "next/server";

const SCAN_SERVICE_URL = "http://localhost:30200/api/scans";

export async function POST() {
  try {
    await fetch(SCAN_SERVICE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    return NextResponse.json({ done: true });
  } catch (error) {
    console.error("Failed to trigger scan:", error);
    return NextResponse.json(
      { error: "Unable to reach scan service" },
      { status: 502 },
    );
  }
}
