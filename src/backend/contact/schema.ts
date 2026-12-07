import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { neonAuthUser } from "../kernel/neon-auth";

/** Where the sender was when they wrote. */
export type ContactContext = { page?: string; submissionId?: string; surveyId?: string };

/** A message sent from the contact form. We answer it from our own email. */
export const contactMessage = pgTable(
  "contact_message",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Null when the sender wasn't signed in.
    userId: uuid("user_id").references(() => neonAuthUser.id, { onDelete: "set null" }),
    // Who sent it, for the rate limit: the user's id, or a hash of their IP address.
    sender: text("sender").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    category: text("category", { enum: ["question", "problem", "feedback"] }).notNull(),
    message: text("message").notNull(),
    context: jsonb("context").$type<ContactContext>().notNull(),
    // Changed by hand once we answer it.
    status: text("status", { enum: ["new", "answered"] }).default("new").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("contact_message_sender_createdAt_idx").on(table.sender, table.createdAt)],
);
