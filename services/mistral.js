import { Mistral } from "@mistralai/mistralai";
import config from "../config/env.js";
import { measureLatency } from "../utils/latency.js";

// ----------------------------------------
// Mistral Client
// Initialized once and reused across calls
// ----------------------------------------
const mistral = new Mistral({ apiKey: config.mistral.apiKey });

// ----------------------------------------
// Available Mistral Models
// These are the models exposed to the frontend
// for selection in the ModelSelector component.
// ----------------------------------------
export const MISTRAL_MODELS = [
  {
    id: "mistral-small-latest",
    label: "Mistral Small",
    provider: "mistral",
  },
  {
    id: "mistral-medium-latest",
    label: "Mistral Medium",
    provider: "mistral",
  },
  {
    id: "mistral-large-latest",
    label: "Mistral Large",
    provider: "mistral",
  },
];

// ----------------------------------------
// Call Mistral
// Sends a prompt to a specific Mistral model
// and returns a structured result.
//
// @param {string} prompt   - The user's input prompt
// @param {string} modelId  - One of the MISTRAL_MODELS ids
// @returns {Promise<ModelResult>}
// ----------------------------------------
export async function callMistral(prompt, modelId = "mistral-small-latest") {
  try {
    const { result, latencyMs } = await measureLatency(() =>
      mistral.chat.complete({
        model: modelId,
        messages: [{ role: "user", content: prompt }],
      })
    );

    const choice = result.choices?.[0];
    const responseText = choice?.message?.content ?? "";
    const usage = result.usage ?? {};

    return {
      model: modelId,
      provider: "mistral",
      response: responseText,
      latencyMs,
      tokens: {
        prompt: usage.promptTokens ?? 0,
        completion: usage.completionTokens ?? 0,
        total: usage.totalTokens ?? 0,
      },
      status: "success",
    };
  } catch (err) {
    console.error(`[Mistral] Error calling ${modelId}:`, err.message);

    return {
      model: modelId,
      provider: "mistral",
      response: null,
      latencyMs: null,
      tokens: { prompt: 0, completion: 0, total: 0 },
      status: "error",
      error: err.message,
    };
  }
}