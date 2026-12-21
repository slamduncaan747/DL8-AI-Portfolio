import worker from "@/lib/orbit/worker.mjs";

/** a long song can take minutes to write */
export const maxDuration = 300;

/**
 * Orbit's server side. It only ever uses the visitor's own API key, passed
 * straight through to the provider: the worker is given an empty environment,
 * so no key of this site's can be spent here.
 */
async function handle(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "models" && action !== "compose") return Response.json({ error: "Unknown route." }, { status: 404 });
  const headers = new Headers(req.headers);
  // the worker checks that the request came from this site's own pages
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? new URL(req.url).host;
  const scheme = headers.get("x-forwarded-proto")?.split(",")[0] ?? new URL(req.url).protocol.replace(":", "");
  headers.set("oai-authenticated-user-id", "visitor");
  const body = req.method === "POST" ? await req.text() : undefined;
  return worker.fetch(new Request(`${scheme}://${host}/api/${action}`, { method: req.method, headers, body }), {});
}

export { handle as GET, handle as POST };
