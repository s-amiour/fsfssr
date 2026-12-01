// Helpers shared by the Route Handlers: one JSON shape for every error.
import "server-only";

export type ApiError = { error: string; fields?: Record<string, string> };

export function jsonError(status: number, error: string, fields?: Record<string, string>) {
  const body: ApiError = fields ? { error, fields } : { error };
  return Response.json(body, { status });
}

// request.json() throws on a malformed body: turn that into a 400, not a 500
export async function readJson(
  request: Request,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false, response: jsonError(400, "The body must be valid JSON") };
  }
}

// Logs the real error on the server, sends a generic message to the client
export function serverError(err: unknown) {
  console.error(err);
  return jsonError(500, "Something went wrong on the server");
}
