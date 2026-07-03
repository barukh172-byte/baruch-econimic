import { z } from 'zod';

// Validates individual news items parsed from scrapers
export const NewsItemSchema = z.object({
  id: z.string(),
  source: z.string().min(1),
  title: z.string().min(1),
  link: z.string().url(),
  timestamp: z.string().optional()
});

// Validates the full API response array
export const NewsResponseSchema = z.array(NewsItemSchema);

// Infer TypeScript types from definitions
export type ValidatedNewsItem = z.infer<typeof NewsItemSchema>;
