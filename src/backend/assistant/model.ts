import type { z } from "zod";

/** A message of the conversation the model continues. */
export type ModelMessage = { role: "user" | "assistant"; content: string };

/** Something the model can call. `run` checks the arguments and returns what the model reads. */
export type Tool = {
  name: string;
  description: string;
  parameters: z.ZodObject;
  run: (args: unknown) => Promise<string>;
};

export type ModelEvent =
  | { type: "text"; delta: string }
  | { type: "tool_call"; name: string; args: unknown }
  | { type: "tool_result"; name: string; result: string }
  | { type: "done" }
  | { type: "failure"; error: unknown };

export type ModelInput = {
  system: string;
  messages: ModelMessage[];
  tools: Tool[];
  /** The model has to call a tool before it answers. */
  mustCallTool?: boolean;
};

/**
 * A chat model that answers a conversation, calling its tools as it needs. The stream ends
 * with `done` or `failure`, which carries what a tool or the model threw.
 */
export type Model = {
  /** Recorded with each answer. */
  name: string;
  stream: (input: ModelInput) => AsyncIterable<ModelEvent>;
};
