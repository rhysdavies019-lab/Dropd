import "server-only";
import { NextResponse } from "next/server";
import { getAdmin } from "../auth";

export async function adminOr403() {
  const admin = await getAdmin();
  return admin;
}

export function csvResponse(filename: string, body: string) {
  return new NextResponse("﻿" + body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename.replace(/[^a-z0-9._-]/gi, "-")}"`,
      "Cache-Control": "no-store",
    },
  });
}

export const forbidden = () => new NextResponse("Forbidden", { status: 403 });
