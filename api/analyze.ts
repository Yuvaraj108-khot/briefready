import type { IncomingMessage, ServerResponse } from "node:http";
import { handleAnalyzeRequest } from "./_lib/handler.ts";

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  headers: IncomingMessage["headers"];
  method?: string;
  socket: IncomingMessage["socket"];
}

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (payload: unknown) => void;
}

const MAX_BODY_BYTES = 64 * 1024;

async function readBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      try {
        return JSON.parse(req.body);
      } catch {
        return null;
      }
    }
    return req.body;
  }

  const chunks: Buffer[] = [];
  let total = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error("payload_too_large");
    }
    chunks.push(buffer);
  }

  if (chunks.length === 0) return null;
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function sendJson(
  res: VercelResponse,
  status: number,
  body: unknown,
  headers?: Record<string, string>,
): void {
  if (headers) {
    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }
  }
  res.setHeader("Cache-Control", "no-store");

  if (typeof res.status === "function" && typeof res.json === "function") {
    const nextRes = res.status(status);
    if (typeof nextRes.json === "function") {
      nextRes.json(body);
      return;
    }
  }

  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  let body: unknown;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 413, {
      error: "Request body is too large.",
      code: "payload_too_large",
    });
    return;
  }

  const result = await handleAnalyzeRequest({
    method: req.method || "GET",
    body,
    clientIp: getClientIp(req),
  });

  sendJson(res, result.status, result.body, result.headers);
}
