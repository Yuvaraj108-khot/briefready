import {
  MIN_INPUT_CHARS,
  analyzeRequestSchema,
  resultSchema,
  type AnalyzeResponse,
} from "../../shared/schema.ts";
import { verifyResult } from "../../shared/verifier.ts";
import { buildDemoResult, looksNonProject } from "./demoResponder.ts";
import {
  LlmAdapterError,
  createLlmCaller,
  readLlmConfigFromEnv,
  type LlmCaller,
} from "./llmAdapter.ts";
import { buildUserMessage } from "./prompt.ts";
import { checkRateLimit } from "./rateLimit.ts";

export interface AnalyzeHandlerResponse {
  status: number;
  body: AnalyzeResponse | { error: string; code?: string };
  headers?: Record<string, string>;
}

export interface HandleAnalyzeOptions {
  method: string;
  body: unknown;
  clientIp?: string;
  env?: Record<string, string | undefined>;
  llmCaller?: LlmCaller;
}

function parseJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  // Strip optional markdown code fences if a provider ignores JSON mode
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  return JSON.parse(withoutFence);
}

/**
 * Framework-agnostic request handler for POST /api/analyze.
 * Reused by Vercel (`api/analyze.ts`), Vite dev middleware, and Vitest tests.
 * Never logs or persists pasted client text.
 */
export async function handleAnalyzeRequest(
  options: HandleAnalyzeOptions,
): Promise<AnalyzeHandlerResponse> {
  if (options.method.toUpperCase() !== "POST") {
    return {
      status: 405,
      body: { error: "Use POST to call /api/analyze.", code: "method_not_allowed" },
      headers: { Allow: "POST" },
    };
  }

  const rate = checkRateLimit(options.clientIp ?? "unknown");
  if (!rate.allowed) {
    return {
      status: 429,
      body: {
        error: `Too many requests. Please wait ${rate.retryAfterSeconds}s and try again.`,
        code: "rate_limited",
      },
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    };
  }

  if (options.body === undefined || options.body === null) {
    return {
      status: 400,
      body: {
        error: "Invalid request body. Send JSON with a text field.",
        code: "bad_json",
      },
    };
  }

  const parsedRequest = analyzeRequestSchema.safeParse(options.body);
  if (!parsedRequest.success) {
    const message =
      parsedRequest.error.issues[0]?.message ||
      "Check the pasted message and try again.";
    return {
      status: 400,
      body: { error: message, code: "invalid_input" },
    };
  }

  const { text, replyText } = parsedRequest.data;
  if (text.length < MIN_INPUT_CHARS) {
    return {
      status: 400,
      body: {
        error: `That message looks very short (${text.length} characters). Paste at least ${MIN_INPUT_CHARS} characters so there is enough context to check.`,
        code: "too_short",
      },
    };
  }

  const combinedSource = replyText ? `${text}\n\n${replyText}` : text;
  const env = options.env ?? process.env;
  const isMockMode = env.MOCK === "true";

  if (isMockMode) {
    const demo = buildDemoResult(text, replyText);
    const verified = verifyResult(demo.result, combinedSource);
    return {
      status: 200,
      body: {
        result: verified.result,
        isDemo: true,
        warnings: [...demo.warnings, ...verified.warnings],
        nonProject: demo.nonProject,
      },
    };
  }

  let caller: LlmCaller;
  try {
    if (options.llmCaller) {
      caller = options.llmCaller;
    } else {
      const config = readLlmConfigFromEnv(env);
      if (!config) {
        return {
          status: 503,
          body: {
            error:
              "No AI provider key is configured on the server. Set LLM_API_KEY and LLM_MODEL, or set MOCK=true for demo mode.",
            code: "not_configured",
          },
        };
      }
      caller = createLlmCaller(config);
    }
  } catch (error) {
    if (error instanceof LlmAdapterError) {
      return {
        status: 503,
        body: { error: error.message, code: error.code },
      };
    }
    return {
      status: 500,
      body: { error: "Server configuration error.", code: "server_error" },
    };
  }

  const userMessage = buildUserMessage(text, replyText);
  let lastBadOutput = false;

  // Try once, then retry once if JSON or Zod schema validation fails.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const reminder =
      attempt === 1
        ? "Your previous reply did not match the required JSON schema. Return ONLY valid JSON with summary and items matching the schema exactly."
        : undefined;

    let rawText: string;
    try {
      rawText = await caller(userMessage, reminder);
    } catch (error) {
      if (error instanceof LlmAdapterError) {
        const status = error.code === "timeout" ? 504 : 502;
        return {
          status,
          body: { error: error.message, code: error.code },
        };
      }
      return {
        status: 502,
        body: {
          error: "The AI provider failed to respond. Please try again.",
          code: "provider_error",
        },
      };
    }

    let candidateJson: unknown;
    try {
      candidateJson = parseJsonObject(rawText);
    } catch {
      lastBadOutput = true;
      continue;
    }

    const schemaCheck = resultSchema.safeParse(candidateJson);
    if (!schemaCheck.success) {
      lastBadOutput = true;
      continue;
    }

    const verified = verifyResult(schemaCheck.data, combinedSource);
    const nonProject = looksNonProject(combinedSource);
    return {
      status: 200,
      body: {
        result: verified.result,
        isDemo: false,
        warnings: nonProject
          ? [
              "This text does not appear to describe a project request. Double-check before sending.",
              ...verified.warnings,
            ]
          : verified.warnings,
        nonProject,
      },
    };
  }

  return {
    status: 502,
    body: {
      error: lastBadOutput
        ? "The AI returned an invalid brief format twice. Please try again."
        : "Unable to analyse this message right now. Please try again.",
      code: "bad_json",
    },
  };
}
