import type { NextRequest } from "next/server";
import { z } from "zod";
import { findWorkspace, workspaceStore } from "@/modules/creative/store";

/** New events since `after`, plus the evidence they mention. The run page polls this while the agent works. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/w/[slug]/runs/[id]">) {
  const { slug, id } = await params;
  const after = z.coerce.number().int().min(0).catch(0).parse(request.nextUrl.searchParams.get("after"));
  const workspace = await findWorkspace(slug);
  const store = workspace && workspaceStore(workspace.id);
  // Status is read first: if the run ends in between, the next poll still collects its last events.
  const run = await store?.findRun(id);
  if (!store || !run) return Response.json({ error: "Not found" }, { status: 404 });
  const [events, evidence] = await Promise.all([store.listRunEvents(id, after), store.listEvidence(id)]);
  return Response.json({ status: run.status, error: run.error, events, evidence });
}
