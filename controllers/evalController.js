import { runEvaluation, getAvailableModels } from "../services/runner.js";
import supabase from "../config/supabase.js";

// ----------------------------------------
// POST /api/run-evaluation
// Receives a prompt + selected model IDs,
// runs all models in parallel, returns results.
//
// Request body:
// {
//   prompt:   string,
//   modelIds: string[]
// }
// ----------------------------------------
export async function runEvaluationHandler(req, res) {
  const { prompt, modelIds } = req.body;

  // -- Input Validation --
  if (!prompt || typeof prompt !== "string" || prompt.trim() === "") {
    return res.status(400).json({ error: "prompt is required and must be a non-empty string." });
  }

  if (!Array.isArray(modelIds) || modelIds.length === 0) {
    return res.status(400).json({ error: "modelIds must be a non-empty array of model ID strings." });
  }

  try {
    const evaluation = await runEvaluation(prompt.trim(), modelIds);
    return res.status(200).json(evaluation);
  } catch (err) {
    console.error("[runEvaluationHandler] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// POST /api/save-experiment
// Saves a completed evaluation run to Supabase
// along with an optional title.
//
// Request body:
// {
//   title:       string,
//   prompt:      string,
//   modelIds:    string[],
//   results:     ModelResult[],
//   summary:     object,
//   startedAt:   string (ISO),
//   completedAt: string (ISO)
// }
// ----------------------------------------
export async function saveExperimentHandler(req, res) {
  const {
    title,
    prompt,
    modelIds,
    results,
    summary,
    startedAt,
    completedAt,
  } = req.body;

  // -- Input Validation --
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "prompt is required." });
  }

  if (!Array.isArray(results) || results.length === 0) {
    return res.status(400).json({ error: "results must be a non-empty array." });
  }

  try {
    const { data, error } = await supabase
      .from("experiments")
      .insert([
        {
          title: title?.trim() || `Experiment — ${new Date().toLocaleString()}`,
          prompt: prompt.trim(),
          model_ids: modelIds,
          results,
          summary,
          started_at: startedAt,
          completed_at: completedAt,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      message: "Experiment saved successfully.",
      experiment: data,
    });
  } catch (err) {
    console.error("[saveExperimentHandler] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// GET /api/experiments
// Retrieves all saved experiments from Supabase,
// sorted by most recent first.
//
// Optional query params:
//   ?limit=10   (default: 20)
//   ?offset=0   (default: 0, for pagination)
// ----------------------------------------
export async function getExperimentsHandler(req, res) {
  const limit = parseInt(req.query.limit) || 20;
  const offset = parseInt(req.query.offset) || 0;

  try {
    const { data, error, count } = await supabase
      .from("experiments")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return res.status(200).json({
      experiments: data,
      total: count,
      limit,
      offset,
    });
  } catch (err) {
    console.error("[getExperimentsHandler] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// GET /api/experiments/:id
// Retrieves a single experiment by ID,
// including all its ratings.
// ----------------------------------------
export async function getExperimentByIdHandler(req, res) {
  const { id } = req.params;

  try {
    const { data, error } = await supabase
      .from("experiments")
      .select(`
        *,
        ratings (
          id,
          model_id,
          provider,
          score,
          notes,
          created_at
        )
      `)
      .eq("id", id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Experiment not found." });
    }

    return res.status(200).json({ experiment: data });
  } catch (err) {
    console.error("[getExperimentByIdHandler] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// POST /api/rate-response
// Saves a user rating for a specific model
// response within an experiment.
//
// Request body:
// {
//   experimentId: string (UUID),
//   modelId:      string,
//   provider:     string,
//   score:        number (1–5),
//   notes:        string (optional)
// }
// ----------------------------------------
export async function rateResponseHandler(req, res) {
  const { experimentId, modelId, provider, score, notes } = req.body;

  // -- Input Validation --
  if (!experimentId) {
    return res.status(400).json({ error: "experimentId is required." });
  }

  if (!modelId || !provider) {
    return res.status(400).json({ error: "modelId and provider are required." });
  }

  if (
    typeof score !== "number" ||
    !Number.isInteger(score) ||
    score < 1 ||
    score > 5
  ) {
    return res.status(400).json({ error: "score must be an integer between 1 and 5." });
  }

  try {
    const { data, error } = await supabase
      .from("ratings")
      .upsert(
        [
          {
            experiment_id: experimentId,
            model_id: modelId,
            provider,
            score,
            notes: notes?.trim() || null,
          },
        ],
        { onConflict: "experiment_id,model_id" }
      )
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      message: "Rating saved successfully.",
      rating: data,
    });
  } catch (err) {
    console.error("[rateResponseHandler] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// GET /api/models
// Returns all available models across
// all providers. Used by the frontend
// ModelSelector component.
// ----------------------------------------
export async function getModelsHandler(_req, res) {
  try {
    const models = getAvailableModels();
    return res.status(200).json({ models });
  } catch (err) {
    console.error("[getModelsHandler] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}