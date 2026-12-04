import { index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { submission } from "../recommendations/schema";

export const chatMessage = pgTable(
  "chat_message",
  {
    // Also gives the order of the messages.
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => submission.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    // The model that wrote the message. Null when the user did.
    model: text("model"),
  },
  (table) => [index("chat_message_submissionId_idx").on(table.submissionId)],
);
