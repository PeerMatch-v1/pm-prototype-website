import { and, count, eq, gte } from "drizzle-orm";
import { db } from "../kernel/db";
import { contactMessage } from "./schema";

export type NewContactMessage = Omit<typeof contactMessage.$inferInsert, "status">;

/** Saves a message. */
async function saveMessage(message: NewContactMessage) {
  await db.insert(contactMessage).values(message);
}

/** How many messages the sender wrote since the moment. */
async function countMessagesSince(sender: string, since: Date) {
  const [row] = await db
    .select({ count: count() })
    .from(contactMessage)
    .where(and(eq(contactMessage.sender, sender), gte(contactMessage.createdAt, since)));
  return row?.count ?? 0;
}

/** How the contact use cases reach the database. `index.ts` injects it. */
export const contactRepository = { saveMessage, countMessagesSince };

export type ContactRepository = typeof contactRepository;
