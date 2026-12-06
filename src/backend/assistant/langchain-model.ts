import {
  AIMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
  type AIMessageChunk,
  type BaseMessage,
} from "@langchain/core/messages";
import type { chatModel as kernelChatModel } from "../kernel/ai";
import type { Model, ModelEvent, ModelInput } from "./model";

/** How many times the model can call tools before it must answer. */
const MOST_TOOL_ROUNDS = 3;

/** The kernel's chat model, behind the assistant's model interface. */
export function createLangChainModel(chatModel: typeof kernelChatModel, name: string): Model {
  async function* stream({ system, messages, tools, mustCallTool = false }: ModelInput): AsyncGenerator<ModelEvent> {
    const history: BaseMessage[] = [
      new SystemMessage(system),
      ...messages.map(({ role, content }) => (role === "user" ? new HumanMessage(content) : new AIMessage(content))),
    ];
    const specs = tools.map(({ name, description, parameters }) => ({ name, description, schema: parameters }));
    const withTools = chatModel.bindTools(specs);
    const callingTool = chatModel.bindTools(specs, { tool_choice: "required" });
    // The history can hold tool calls, so the tools stay declared when the model must answer.
    const answering = chatModel.bindTools(specs, { tool_choice: "none" });

    try {
      for (let round = 0; round <= MOST_TOOL_ROUNDS; round++) {
        // The last round has no tools, so the model has to answer.
        const runnable =
          round === MOST_TOOL_ROUNDS ? answering : round === 0 && mustCallTool ? callingTool : withTools;
        let reply: AIMessageChunk | undefined;
        for await (const chunk of await runnable.stream(history)) {
          if (chunk.text) yield { type: "text", delta: chunk.text };
          reply = reply ? reply.concat(chunk) : chunk;
        }
        const calls = reply?.tool_calls ?? [];
        if (!reply || calls.length === 0) {
          yield { type: "done" };
          return;
        }

        history.push(reply);
        for (const call of calls) {
          yield { type: "tool_call", name: call.name, args: call.args };
          const tool = tools.find(({ name }) => name === call.name);
          const result = tool ? await tool.run(call.args) : `There is no tool named ${call.name}.`;
          yield { type: "tool_result", name: call.name, result };
          history.push(new ToolMessage({ content: result, tool_call_id: call.id ?? call.name }));
        }
      }
    } catch (error) {
      yield { type: "failure", error };
    }
  }

  return { name, stream };
}
