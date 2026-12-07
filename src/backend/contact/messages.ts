import type { ContactRepository } from "./repository";
import type { ContactContext } from "./schema";

/** How many messages one sender can write in an hour. */
export const MESSAGES_PER_HOUR = 5;

const HOUR = 60 * 60 * 1000;

export type ContactCategory = "question" | "problem" | "feedback";

/** A message as the sender wrote it, already validated. */
export type Written = {
  name: string;
  email: string;
  category: ContactCategory;
  message: string;
  context: ContactContext;
  /** A field people don't see. Only bots fill it in. */
  website: string;
};

/** Who sent the message: a signed-in user, or someone known only by their IP address. */
export type Sender = { userId: string } | { ip: string };

/** A saved message, as the team is told about it. */
export type Notice = Omit<Written, "website"> & { id: string; userId: string | null; createdAt: Date };

/** Tells the team about a new message. */
export type Notify = (notice: Notice) => Promise<void>;

type Dependencies = {
  repository: ContactRepository;
  notify: Notify;
  /** Turns an IP address into a key that doesn't reveal it. */
  hashIp: (ip: string) => string;
  clock: () => Date;
  newId: () => string;
};

export function createContact({ repository, notify, hashIp, clock, newId }: Dependencies) {
  /** Saves the message and tells the team, unless the sender wrote too many in the last hour. */
  async function sendMessage(written: Written, from: Sender): Promise<{ sent: true } | { refused: "too_many_messages" }> {
    // A bot filled in the hidden field. It gets no hint that the message was dropped.
    if (written.website !== "") return { sent: true };

    const sender = "userId" in from ? `user:${from.userId}` : `ip:${hashIp(from.ip)}`;
    const now = clock();
    const recent = await repository.countMessagesSince(sender, new Date(now.getTime() - HOUR));
    if (recent >= MESSAGES_PER_HOUR) return { refused: "too_many_messages" };

    const { name, email, category, message: text, context } = written;
    const message = { name, email, category, message: text, context };
    const id = newId();
    const userId = "userId" in from ? from.userId : null;
    await repository.saveMessage({ id, userId, sender, ...message, createdAt: now });

    // The message is saved, so a failed notification doesn't fail the request.
    await notify({ id, userId, createdAt: now, ...message }).catch((error: unknown) =>
      console.error("The contact message was saved, but the team wasn't notified.", error),
    );
    return { sent: true };
  }

  return { sendMessage };
}
