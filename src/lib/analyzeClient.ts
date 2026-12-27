import {
  analyzeResponseSchema,
  type AnalyzeResponse,
} from "../../shared/schema";

export class AnalyzeClientError extends Error {
  public readonly kind:
    | "network"
    | "bad_json"
    | "validation"
    | "rate_limited"
    | "server"
    | "timeout";

  constructor(
    kind: AnalyzeClientError["kind"],
    message: string,
  ) {
    super(message);
    this.name = "AnalyzeClientError";
    this.kind = kind;
  }
}

export async function analyzeRequest(
  text: string,
  replyText?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AnalyzeResponse> {
  let response: Response;
  try {
    response = await fetchImpl("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        replyText && replyText.trim() ? { text, replyText } : { text },
      ),
    });
  } catch {
    throw new AnalyzeClientError(
      "network",
      "Could not reach BriefReady. Check your internet connection and try again.",
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new AnalyzeClientError(
      "bad_json",
      "The server sent an unreadable response. Please try again.",
    );
  }

  if (!response.ok) {
    const serverMessage =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof (data as { error?: unknown }).error === "string"
        ? (data as { error: string }).error
        : "Something went wrong while analysing this message. Please try again.";

    if (response.status === 429) {
      throw new AnalyzeClientError("rate_limited", serverMessage);
    }
    if (response.status === 504) {
      throw new AnalyzeClientError("timeout", serverMessage);
    }
    if (response.status === 400) {
      throw new AnalyzeClientError("validation", serverMessage);
    }
    if (
      typeof data === "object" &&
      data !== null &&
      "code" in data &&
      (data as { code?: unknown }).code === "bad_json"
    ) {
      throw new AnalyzeClientError("bad_json", serverMessage);
    }
    throw new AnalyzeClientError("server", serverMessage);
  }

  const parsed = analyzeResponseSchema.safeParse(data);
  if (!parsed.success) {
    throw new AnalyzeClientError(
      "bad_json",
      "The server response did not match the expected brief format. Please try again.",
    );
  }

  return parsed.data;
}
