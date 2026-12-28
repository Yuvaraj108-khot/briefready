import { BRIEF_RESULT_JSON_SCHEMA, SYSTEM_PROMPT } from "./prompt.ts";

export type LlmProvider = "gemini" | "openai" | "groq";

export interface LlmConfig {
  provider: LlmProvider;
  apiKey: string;
  model: string;
  timeoutMs?: number;
}

export class LlmAdapterError extends Error {
  public readonly code: "timeout" | "provider_error" | "misconfigured";

  constructor(
    code: "timeout" | "provider_error" | "misconfigured",
    message: string,
  ) {
    super(message);
    this.name = "LlmAdapterError";
    this.code = code;
  }
}

export type LlmCaller = (
  userMessage: string,
  extraSystemReminder?: string,
) => Promise<string>;

const DEFAULT_TIMEOUT_MS = 25_000;
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

const GROQ_STRICT_MODELS = new Set([
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "meta-models/muse-spark-open",
]);

export function readLlmConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): LlmConfig | null {
  const apiKey = env.LLM_API_KEY?.trim() || env.GROQ_API_KEY?.trim();
  const rawProvider =
    env.LLM_PROVIDER?.trim().toLowerCase() ||
    (env.GROQ_API_KEY?.trim() ? "groq" : "gemini");

  if (
    rawProvider !== "openai" &&
    rawProvider !== "gemini" &&
    rawProvider !== "groq"
  ) {
    throw new LlmAdapterError(
      "misconfigured",
      `Unsupported LLM_PROVIDER "${rawProvider}". Use "groq", "gemini", or "openai".`,
    );
  }

  const model =
    env.LLM_MODEL?.trim() || (rawProvider === "groq" ? DEFAULT_GROQ_MODEL : "");

  if (!apiKey || !model) {
    return null;
  }

  return {
    provider: rawProvider,
    apiKey,
    model,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  };
}

function buildResponseFormat(provider: "openai" | "groq", model: string) {
  if (provider === "groq" && !GROQ_STRICT_MODELS.has(model)) {
    return { type: "json_object" as const };
  }
  return {
    type: "json_schema" as const,
    json_schema: {
      name: "briefready_result",
      strict: true,
      schema: BRIEF_RESULT_JSON_SCHEMA,
    },
  };
}

/**
 * Single provider adapter for structured JSON output.
 * Supports:
 * - Groq (`https://api.groq.com/openai/v1/chat/completions`, strict `json_schema` on supported models)
 * - OpenAI Chat Completions (`response_format: { type: "json_schema", strict: true }`)
 * - Google Gemini generateContent (`x-goog-api-key` header + `responseJsonSchema`)
 *
 * The API key stays strictly server-side and is never logged or sent to the browser.
 */
export function createLlmCaller(
  config: LlmConfig,
  fetchImpl: typeof fetch = fetch,
): LlmCaller {
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return async function callLlm(
    userMessage: string,
    extraSystemReminder?: string,
  ): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const systemInstruction = extraSystemReminder
      ? `${SYSTEM_PROMPT}\n\n${extraSystemReminder}`
      : SYSTEM_PROMPT;

    try {
      if (config.provider === "openai" || config.provider === "groq") {
        const endpoint =
          config.provider === "groq"
            ? "https://api.groq.com/openai/v1/chat/completions"
            : "https://api.openai.com/v1/chat/completions";

        const response = await fetchImpl(endpoint, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            model: config.model,
            temperature: 0,
            messages: [
              { role: "system", content: systemInstruction },
              { role: "user", content: userMessage },
            ],
            response_format: buildResponseFormat(config.provider, config.model),
          }),
        });

        if (!response.ok) {
          throw new LlmAdapterError(
            "provider_error",
            `AI provider returned HTTP ${response.status}.`,
          );
        }

        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string | null } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) {
          throw new LlmAdapterError(
            "provider_error",
            "AI provider returned an empty response.",
          );
        }
        return content;
      }

      // Google Gemini REST API (`generateContent` with `responseJsonSchema`)
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model,
      )}:generateContent`;

      const response = await fetchImpl(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": config.apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userMessage }],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            responseJsonSchema: BRIEF_RESULT_JSON_SCHEMA,
          },
        }),
      });

      if (!response.ok) {
        throw new LlmAdapterError(
          "provider_error",
          `AI provider returned HTTP ${response.status}.`,
        );
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof content !== "string" || !content.trim()) {
        throw new LlmAdapterError(
          "provider_error",
          "AI provider returned an empty response.",
        );
      }
      return content;
    } catch (error) {
      if (error instanceof LlmAdapterError) {
        throw error;
      }
      if (error instanceof Error && error.name === "AbortError") {
        throw new LlmAdapterError(
          "timeout",
          "The AI request timed out. Please try again.",
        );
      }
      throw new LlmAdapterError(
        "provider_error",
        "Could not reach the AI provider. Please try again.",
      );
    } finally {
      clearTimeout(timer);
    }
  };
}
