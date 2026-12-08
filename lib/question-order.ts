import type { Prisma } from "@prisma/client";

/**
 * Deterministic ordering for chapter questions across Listening and Reading tests.
 *
 * - Reading Part A uses (section, section_order) [1..20].
 * - Listening Part B uses questionNumber [25..30] matching the audio extract order.
 * - Reading Part C uses (section, questionNumber) [1..8].
 * - Chapters without explicit numbering preserve insertion order via createdAt.
 */
export const QUESTION_ORDER_BY: Prisma.QuestionOrderByWithRelationInput[] = [
  { section: { sort: "asc", nulls: "last" } },
  { section_order: { sort: "asc", nulls: "last" } },
  { questionNumber: { sort: "asc", nulls: "last" } },
  { createdAt: "asc" },
];
