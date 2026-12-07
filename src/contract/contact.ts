import { z } from "zod";

export const CONTACT_CATEGORIES = ["question", "problem", "feedback"] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

/** Where the user was when they wrote. Every field is optional. */
export const contactContext = z.object({
  /** The path of the page they came from. */
  page: z.string().max(500).optional(),
  submissionId: z.uuid().optional(),
  surveyId: z.uuid().optional(),
});

export type ContactContext = z.infer<typeof contactContext>;

// POST /api/v1/contact

export const contactMessage = z.object({
  name: z.string().trim().min(1, "Tell us your name").max(200, "Use up to 200 characters"),
  email: z.email("Enter an email we can answer").max(320, "Use up to 320 characters"),
  category: z.enum(CONTACT_CATEGORIES),
  message: z.string().trim().min(1, "Write a message").max(5000, "Write up to 5,000 characters"),
  context: contactContext.default({}),
  /** Hidden from people. Only bots fill it in, and their messages are dropped. */
  website: z.string().max(500).default(""),
});

export type ContactMessage = z.input<typeof contactMessage>;

export const contactResponse = z.object({ sent: z.literal(true) });

export type ContactResponse = z.infer<typeof contactResponse>;
