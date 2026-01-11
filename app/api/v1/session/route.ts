import { getAppSession } from "@/lib/session";
import { checkAccess } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  console.log("GET /api/session called", req.url);
  const session = await getAppSession();
  const accessCheck = checkAccess(session, ["admin", "user", "guest"]);
  if (accessCheck) return accessCheck;

  return NextResponse.json({ user: session }, { status: 200 });
}
