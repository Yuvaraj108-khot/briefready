import { z } from "zod";

export const MAX_INPUT_CHARS = 4000;
export const MAX_REPLY_CHARS = 4000;
export const MIN_INPUT_CHARS = 20;
export const TO_BE_CONFIRMED = "To be confirmed";

export const CATEGORIES = [
  "pages",
  "features",
  "content",
  "style",
  "deadline",
  "done_criteria",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  pages: "Pages & scope",
  features: "Features",
  content: "Content",
  style: "Style & tone",
  deadline: "Deadline",
  done_criteria: "Done criteria",
};

/**
 * Priority order for client questions (most blocking first).
 * Used in code so ordering never depends on the AI.
 */
export const QUESTION_PRIORITY: readonly Category[] = [
  "done_criteria",
  "pages",
  "features",
  "deadline",
  "content",
  "style",
] as const;

export const STATUSES = ["confirmed", "unclear", "missing"] as const;

export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
};

export const categorySchema = z.enum(CATEGORIES);
export const statusSchema = z.enum(STATUSES);

/**
 * Single extracted brief item.
 *
 * Structural schema only: semantic rules (for example, downgrading a
 * "confirmed" item with a missing or invented quote, and adding absent
 * categories) are enforced by `verifyResult` in shared/verifier.ts.
 */
export const itemSchema = z.object({
  id: z.string().min(1),
  category: categorySchema,
  label: z.string().min(1),
  status: statusSchema,
  quote: z.string().nullable(),
  value: z.string().min(1),
  question: z.string().nullable(),
});

export type Item = z.infer<typeof itemSchema>;

export const resultSchema = z.object({
  summary: z.string().min(1),
  items: z.array(itemSchema),
});

export type Result = z.infer<typeof resultSchema>;

/**
 * Request body for POST /api/analyze.
 * `replyText` is sent when re-analysing an original request together
 * with a client reply.
 */
export const analyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste a client request before analysing.")
    .max(
      MAX_INPUT_CHARS,
      `Keep the request under ${MAX_INPUT_CHARS.toLocaleString()} characters.`,
    ),
  replyText: z
    .string()
    .trim()
    .max(
      MAX_REPLY_CHARS,
      `Keep the client reply under ${MAX_REPLY_CHARS.toLocaleString()} characters.`,
    )
    .optional(),
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

/**
 * Verified response returned by POST /api/analyze.
 */
export const analyzeResponseSchema = z.object({
  result: resultSchema,
  isDemo: z.boolean(),
  warnings: z.array(z.string()).default([]),
  nonProject: z.boolean().optional(),
});

export type AnalyzeResponse = z.infer<typeof analyzeResponseSchema>;
