import { NextRequest, NextResponse } from "next/server";
import { getAppSession } from "@/lib/session";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method;

  const session = await getAppSession();

  return NextResponse.next();
}
