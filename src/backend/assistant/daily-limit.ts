import type { AssistantRepository } from "./repository";

/** How many messages a user can send in a UTC day, across their surveys and chats. */
export const DAILY_LIMIT = 30;

type Dependencies = {
  repository: Pick<AssistantRepository, "countMessages" | "reserveMessage" | "refundMessage">;
  clock: () => Date;
};

/**
 * The daily limit, which surveys and chats share. A message counts as soon as it is sent, before
 * the model answers, so stopping an answer or sending several at once can't go past it. Only an
 * answer the model or the search failed gives the message back.
 */
export function createDailyLimit({ repository, clock }: Dependencies) {
  /** Today in UTC, as YYYY-MM-DD: the day a message sent now counts on. */
  const today = () => clock().toISOString().slice(0, 10);

  /** How many messages the user sent today, and how many they have left. */
  async function usage(userId: string) {
    const used = await repository.countMessages(userId, today());
    return { used, left: Math.max(0, DAILY_LIMIT - used), limit: DAILY_LIMIT };
  }

  /** Counts a message, when the user has one left today. Returns the day it counts on, or undefined. */
  async function reserve(userId: string) {
    const day = today();
    return (await repository.reserveMessage(userId, day, DAILY_LIMIT)) ? day : undefined;
  }

  /** Gives back a message counted on the day, whose answer failed. */
  const refund = (userId: string, day: string) => repository.refundMessage(userId, day);

  return { usage, reserve, refund };
}
