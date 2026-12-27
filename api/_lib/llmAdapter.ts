import { BRIEF_RESULT_JSON_SCHEMA, SYSTEM_PROMPT } from "./prompt.ts";

export interface LlmConfig {
  provider: "openai" | "gemini";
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

export function readLlmConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): LlmConfig | null {
  const apiKey = env.LLM_API_KEY?.trim();
  const model = env.LLM_MODEL?.trim();
  const rawProvider = (env.LLM_PROVIDER?.trim().toLowerCase() || "gemini");

  if (!apiKey || !model) {
    return null;
  }

  if (rawProvider !== "openai" && rawProvider !== "gemini") {
    throw new LlmAdapterError(
      "misconfigured",
      `Unsupported LLM_PROVIDER "${rawProvider}". Use "gemini" or "openai".`,
    );
  }

  return {
    provider: rawProvider,
    apiKey,
    model,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  };
}

/**
 * Single provider adapter for structured JSON output.
 * Supports:
 * - OpenAI Chat Completions (`response_format: { type: "json_schema", strict: true }`)
 * - Google Gemini generateContent (`responseMimeType: "application/json"`, `responseJsonSchema`)
 *
 * The API key stays strictly server-side and is never logged or sent to the browser.
 */
export function createLlmCaller(config: LlmConfig): LlmCaller {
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
      if (config.provider === "openai") {
        const response = await fetch(
          "https://api.openai.com/v1/chat/completions",
          {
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
              response_format: {
                type: "json_schema",
                json_schema: {
                  name: "briefready_result",
                  strict: true,
                  schema: BRIEF_RESULT_JSON_SCHEMA,
                },
              },
            }),
          },
        );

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
      )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

      const response = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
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
