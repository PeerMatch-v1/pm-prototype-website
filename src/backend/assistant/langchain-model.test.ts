import { AIMessageChunk, type BaseMessage } from "@langchain/core/messages";
import { expect, test } from "vitest";
import { z } from "zod";
import type { chatModel as kernelChatModel } from "../kernel/ai";
import { createLangChainModel } from "./langchain-model";
import type { ModelEvent, Tool } from "./model";

/** A chat model that replies with each chunk in turn, one per call, and records what it read. */
function scriptedChatModel(replies: AIMessageChunk[]) {
  const read: BaseMessage[][] = [];
  const runnable = {
    async stream(history: BaseMessage[]) {
      read.push([...history]);
      const reply = replies.shift() ?? new AIMessageChunk({ content: "Done." });
      return (async function* () {
        yield reply;
      })();
    },
  };
  const chatModel = { bindTools: () => runnable } as unknown as typeof kernelChatModel;
  return { chatModel, read };
}

test("runs at most one search a round, and tells the model the others didn't run", async () => {
  const { chatModel, read } = scriptedChatModel([
    new AIMessageChunk({
      content: "",
      tool_call_chunks: [
        { name: "search", args: JSON.stringify({ query: "one" }), id: "a", index: 0, type: "tool_call_chunk" },
        { name: "search", args: JSON.stringify({ query: "two" }), id: "b", index: 1, type: "tool_call_chunk" },
        { name: "search", args: JSON.stringify({ query: "three" }), id: "c", index: 2, type: "tool_call_chunk" },
      ],
    }),
    new AIMessageChunk({ content: "The answer." }),
  ]);
  const ran: unknown[] = [];
  const search: Tool = {
    name: "search",
    description: "Searches",
    parameters: z.object({ query: z.string() }),
    run: async (args) => {
      ran.push(args);
      return "Found.";
    },
  };

  const events: ModelEvent[] = [];
  for await (const event of createLangChainModel(chatModel, "model-a").stream({
    system: "Answer.",
    messages: [{ role: "user", content: "?" }],
    tools: [search],
  })) {
    events.push(event);
  }

  expect(ran).toEqual([{ query: "one" }]);
  expect(events.filter(({ type }) => type === "tool_call")).toHaveLength(1);
  expect(events.at(-1)).toEqual({ type: "done" });
  // Every call the model made has its answer, as the API requires.
  const answers = read[1].filter((message) => message.getType() === "tool");
  expect(answers.map((message) => message.content)).toEqual(["Found.", expect.stringMatching(/one search/i), expect.stringMatching(/one search/i)]);
});
