import { callMistral, MISTRAL_MODELS } from "./mistral.js";
import { callGroq, GROQ_MODELS } from "./groq.js";

// ----------------------------------------
// All available models across all providers
// Merged into a single registry for easy lookup
// ----------------------------------------
export const ALL_MODELS = [...MISTRAL_MODELS, ...GROQ_MODELS];

// ----------------------------------------
// Get Model By ID
// Looks up model metadata from the registry
//
// @param {string} modelId
// @returns {object | undefined}
// ----------------------------------------
function getModelById(modelId) {
  return ALL_MODELS.find((m) => m.id === modelId);
}

// ----------------------------------------
// Dispatch Single Model Call
// Routes to the correct provider service
// based on model metadata.
//
// @param {string} prompt
// @param {string} modelId
// @returns {Promise<ModelResult>}
// ----------------------------------------
async function dispatchModelCall(prompt, modelId) {
  const model = getModelById(modelId);

  if (!model) {
    // Return a structured error if model ID is unrecognized
    return {
      model: modelId,
      provider: "unknown",
      response: null,
      latencyMs: null,
      tokens: { prompt: 0, completion: 0, total: 0 },
      status: "error",
      error: `Unknown model ID: ${modelId}`,
    };
  }

  switch (model.provider) {
    case "mistral":
      return callMistral(prompt, modelId);
    case "groq":
      return callGroq(prompt, modelId);
    default:
      return {
        model: modelId,
        provider: model.provider,
        response: null,
        latencyMs: null,
        tokens: { prompt: 0, completion: 0, total: 0 },
        status: "error",
        error: `No handler for provider: ${model.provider}`,
      };
  }
}

// ----------------------------------------
// Run Evaluation
// Core function — fires all selected models
// in parallel and collects every result.
//
// Uses Promise.allSettled() so that one model
// failing does NOT cancel the others.
//
// @param {string}   prompt    - The user's input prompt
// @param {string[]} modelIds  - Array of model IDs to evaluate
// @returns {Promise<EvaluationResult>}
// ----------------------------------------
export async function runEvaluation(prompt, modelIds) {
  if (!prompt || typeof prompt !== "string" || prompt.trim() === "") {
    throw new Error("Prompt is required and must be a non-empty string.");
  }

  if (!Array.isArray(modelIds) || modelIds.length === 0) {
    throw new Error("At least one model must be selected.");
  }

  const startedAt = new Date().toISOString();

  // Fire all model calls simultaneously
  const settled = await Promise.allSettled(
    modelIds.map((modelId) => dispatchModelCall(prompt, modelId))
  );

  // Normalize results — fulfilled or rejected
  const results = settled.map((outcome, index) => {
    if (outcome.status === "fulfilled") {
      return outcome.value;
    }

    // Promise itself rejected (unexpected — services should never throw)
    return {
      model: modelIds[index],
      provider: "unknown",
      response: null,
      latencyMs: null,
      tokens: { prompt: 0, completion: 0, total: 0 },
      status: "error",
      error: outcome.reason?.message ?? "Unexpected failure",
    };
  });

  // ----------------------------------------
  // Summary Statistics
  // Computed across all successful results
  // ----------------------------------------
  const successful = results.filter((r) => r.status === "success");
  const failed = results.filter((r) => r.status === "error");

  const avgLatencyMs =
    successful.length > 0
      ? Math.round(
          successful.reduce((sum, r) => sum + r.latencyMs, 0) /
            successful.length
        )
      : null;

  const fastestModel =
    successful.length > 0
      ? successful.reduce((a, b) => (a.latencyMs < b.latencyMs ? a : b)).model
      : null;

  return {
    prompt,
    modelIds,
    startedAt,
    completedAt: new Date().toISOString(),
    results,
    summary: {
      total: results.length,
      successful: successful.length,
      failed: failed.length,
      avgLatencyMs,
      fastestModel,
    },
  };
}

// ----------------------------------------
// Get All Available Models
// Used by the frontend ModelSelector to
// populate model options dynamically.
// ----------------------------------------
export function getAvailableModels() {
  return ALL_MODELS;
}