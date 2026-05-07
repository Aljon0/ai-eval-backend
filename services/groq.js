import Groq from "groq-sdk";
import config from "../config/env.js";
import { measureLatency } from "../utils/latency.js";

// ----------------------------------------
// Groq Client
// Initialized once and reused across calls
// ----------------------------------------
const groq = new Groq({ apiKey: config.groq.apiKey });

// ----------------------------------------
// Available Groq Models
// These are the models exposed to the frontend
// for selection in the ModelSelector component.
// ----------------------------------------
export const GROQ_MODELS = [
  {
    id: "llama-3.3-70b-versatile",
    label: "LLaMA 3.3 70B",
    provider: "groq",
  },
  {
    id: "llama-3.1-8b-instant",
    label: "LLaMA 3.1 8B Instant",
    provider: "groq",
  },
  {
    id: "mixtral-8x7b-32768",
    label: "Mixtral 8x7B",
    provider: "groq",
  },
  {
    id: "gemma2-9b-it",
    label: "Gemma 2 9B",
    provider: "groq",
  },
];

// ----------------------------------------
// Call Groq
// Sends a prompt to a specific Groq-hosted model
// and returns a structured result.
//
// @param {string} prompt   - The user's input prompt
// @param {string} modelId  - One of the GROQ_MODELS ids
// @returns {Promise<ModelResult>}
// ----------------------------------------
export async function callGroq(prompt, modelId = "llama-3.3-70b-versatile") {
  try {
    const { result, latencyMs } = await measureLatency(() =>
      groq.chat.completions.create({
        model: modelId,
        messages: [{ role: "user", content: prompt }],
      })
    );

    const choice = result.choices?.[0];
    const responseText = choice?.message?.content ?? "";
    const usage = result.usage ?? {};

    return {
      model: modelId,
      provider: "groq",
      response: responseText,
      latencyMs,
      tokens: {
        prompt: usage.prompt_tokens ?? 0,
        completion: usage.completion_tokens ?? 0,
        total: usage.total_tokens ?? 0,
      },
      status: "success",
    };
  } catch (err) {
    console.error(`[Groq] Error calling ${modelId}:`, err.message);

    return {
      model: modelId,
      provider: "groq",
      response: null,
      latencyMs: null,
      tokens: { prompt: 0, completion: 0, total: 0 },
      status: "error",
      error: err.message,
    };
  }
}