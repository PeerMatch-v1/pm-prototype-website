import { beforeEach, describe, expect, test } from "vitest";
import { contactMessage } from "@/contract/contact";
import { discordPayload } from "./discord";
import { createContact, MESSAGES_PER_HOUR, type Notice, type Written } from "./messages";
import type { NewContactMessage } from "./repository";

const HOUR = 60 * 60 * 1000;

let saved: NewContactMessage[];
let notices: Notice[];
let notifyFails: boolean;
let now: Date;
let ids: number;

const contact = () =>
  createContact({
    repository: {
      saveMessage: async (message) => void saved.push(message),
      countMessagesSince: async (sender, since) =>
        saved.filter((message) => message.sender === sender && message.createdAt! >= since).length,
    },
    notify: async (notice) => {
      if (notifyFails) throw new Error("Discord is down");
      notices.push(notice);
    },
    hashIp: (ip) => `hash(${ip})`,
    clock: () => now,
    newId: () => `message-${++ids}`,
  });

const written = (change: Partial<Written> = {}): Written => ({
  name: "Ana Lima",
  email: "ana@example.com",
  category: "problem",
  message: "The search failed.",
  context: { page: "/submissions/new" },
  website: "",
  ...change,
});

beforeEach(() => {
  saved = [];
  notices = [];
  notifyFails = false;
  now = new Date("2026-12-07T12:00:00Z");
  ids = 0;
});

describe("sending a message", () => {
  test("saves it with who sent it and where they were, and tells the team", async () => {
    const result = await contact().sendMessage(written({ context: { surveyId: "survey-1" } }), { userId: "user-ana" });

    expect(result).toEqual({ sent: true });
    expect(saved).toEqual([
      {
        id: "message-1",
        userId: "user-ana",
        sender: "user:user-ana",
        name: "Ana Lima",
        email: "ana@example.com",
        category: "problem",
        message: "The search failed.",
        context: { surveyId: "survey-1" },
        createdAt: now,
      },
    ]);
    expect(notices).toEqual([
      {
        id: "message-1",
        userId: "user-ana",
        name: "Ana Lima",
        email: "ana@example.com",
        category: "problem",
        message: "The search failed.",
        context: { surveyId: "survey-1" },
        createdAt: now,
      },
    ]);
  });

  test("knows anonymous senders only by a hash of their IP address", async () => {
    await contact().sendMessage(written(), { ip: "203.0.113.7" });

    expect(saved[0]).toMatchObject({ userId: null, sender: "ip:hash(203.0.113.7)" });
  });

  test("still succeeds when the team can't be notified, since the message is saved", async () => {
    notifyFails = true;

    expect(await contact().sendMessage(written(), { ip: "203.0.113.7" })).toEqual({ sent: true });
    expect(saved).toHaveLength(1);
  });

  test("drops what a bot sends, without telling it", async () => {
    const result = await contact().sendMessage(written({ website: "https://spam.example" }), { ip: "203.0.113.7" });

    expect(result).toEqual({ sent: true });
    expect(saved).toEqual([]);
    expect(notices).toEqual([]);
  });
});

describe("the rate limit", () => {
  test(`refuses a sender's message after ${MESSAGES_PER_HOUR} in an hour`, async () => {
    const { sendMessage } = contact();
    for (let i = 0; i < MESSAGES_PER_HOUR; i++) await sendMessage(written(), { ip: "203.0.113.7" });

    expect(await sendMessage(written(), { ip: "203.0.113.7" })).toEqual({ refused: "too_many_messages" });
    expect(saved).toHaveLength(MESSAGES_PER_HOUR);
  });

  test("counts each sender apart", async () => {
    const { sendMessage } = contact();
    for (let i = 0; i < MESSAGES_PER_HOUR; i++) await sendMessage(written(), { ip: "203.0.113.7" });

    expect(await sendMessage(written(), { ip: "198.51.100.2" })).toEqual({ sent: true });
    expect(await sendMessage(written(), { userId: "user-ana" })).toEqual({ sent: true });
  });

  test("lets the sender write again an hour later", async () => {
    const { sendMessage } = contact();
    for (let i = 0; i < MESSAGES_PER_HOUR; i++) await sendMessage(written(), { ip: "203.0.113.7" });
    now = new Date(now.getTime() + HOUR + 1);

    expect(await sendMessage(written(), { ip: "203.0.113.7" })).toEqual({ sent: true });
  });
});

describe("the Discord message", () => {
  const notice: Notice = {
    id: "message-1",
    userId: null,
    name: "Ana Lima",
    email: "ana@example.com",
    category: "feedback",
    message: "@everyone ".repeat(500),
    context: { page: "/surveys", surveyId: "survey-1" },
    createdAt: new Date("2026-12-07T12:00:00Z"),
  };

  test("shows who wrote, where they were, and pings nobody", () => {
    const payload = discordPayload(notice);

    expect(payload.allowed_mentions).toEqual({ parse: [] });
    expect(payload.embeds[0].title).toBe("Feedback from the contact form");
    expect(payload.embeds[0].fields).toEqual([
      { name: "From", value: "Ana Lima <ana@example.com>" },
      { name: "Signed in", value: "No", inline: true },
      { name: "Page", value: "/surveys", inline: true },
      { name: "Survey", value: "survey-1", inline: true },
    ]);
  });

  test("cuts the message to what Discord accepts", () => {
    expect(discordPayload(notice).embeds[0].description).toHaveLength(4096);
  });
});

describe("the contract", () => {
  const valid = { name: "Ana", email: "ana@example.com", category: "question", message: "Hi" };

  test("accepts a message without context or the hidden field", () => {
    expect(contactMessage.parse(valid)).toEqual({ ...valid, context: {}, website: "" });
  });

  test("names each invalid field", () => {
    const result = contactMessage.safeParse({ name: " ", email: "nope", category: "spam", message: "" });

    expect(Object.keys(result.error!.flatten().fieldErrors).sort()).toEqual(["category", "email", "message", "name"]);
  });

  test("refuses ids that aren't ids", () => {
    expect(contactMessage.safeParse({ ...valid, context: { submissionId: "../admin" } }).success).toBe(false);
  });
});
