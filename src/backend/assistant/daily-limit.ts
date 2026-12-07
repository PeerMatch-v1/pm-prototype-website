import type { AssistantRepository } from "./repository";

/** How many messages a user can send in a UTC day, across their surveys and chats. */
export const DAILY_LIMIT = 30;

/** The daily limit, which surveys and chats share. A message counts once its answer is saved. */
export function createDailyLimit({ repository, clock }: { repository: Pick<AssistantRepository, "countMessages">; clock: () => Date }) {
  /** Today in UTC, as YYYY-MM-DD: the day a message sent now counts on. */
  const today = () => clock().toISOString().slice(0, 10);

  /** How many messages the user sent today, and how many they have left. */
  async function usage(userId: string) {
    const used = await repository.countMessages(userId, today());
    return { used, left: Math.max(0, DAILY_LIMIT - used), limit: DAILY_LIMIT };
  }

  /** Whether the user can send another message today. */
  const allows = async (userId: string) => (await usage(userId)).left > 0;

  return { today, usage, allows };
}
