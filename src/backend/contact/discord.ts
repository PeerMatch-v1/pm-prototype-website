import type { Notice, Notify } from "./messages";

const CATEGORY = { question: "Question", problem: "Something broke", feedback: "Feedback" };

/** Discord's limit on an embed's description. */
const DESCRIPTION_LIMIT = 4096;

/** What Discord shows for a message: who wrote, about what, and where they were. */
export function discordPayload({ id, name, email, category, message, context, userId, createdAt }: Notice) {
  const fields = [
    { name: "From", value: `${name} <${email}>` },
    { name: "Signed in", value: userId ? `Yes (user ${userId})` : "No", inline: true },
    context.page && { name: "Page", value: context.page, inline: true },
    context.submissionId && { name: "Submission", value: context.submissionId, inline: true },
    context.surveyId && { name: "Survey", value: context.surveyId, inline: true },
  ].filter(Boolean);
  return {
    // Nobody is pinged, whatever the message says.
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: `${CATEGORY[category]} from the contact form`,
        description: message.slice(0, DESCRIPTION_LIMIT),
        fields,
        footer: { text: `Message ${id}` },
        timestamp: createdAt.toISOString(),
      },
    ],
  };
}

/** Posts each new message to a Discord channel through its webhook. */
export function discordNotifier(webhookUrl: string | undefined): Notify {
  return async (notice) => {
    if (!webhookUrl) return;
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(discordPayload(notice)),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Discord answered ${response.status}: ${await response.text()}`);
  };
}
