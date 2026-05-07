// ----------------------------------------
// AI Eval Playground — Frontend API Service
// Connects every frontend feature to the
// Express backend we built.
//
// Base URL is read from Next.js env vars.
// Create a .env.local in your frontend root:
//   NEXT_PUBLIC_API_URL=http://localhost:4000/api
// ----------------------------------------

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

// ----------------------------------------
// Types
// ----------------------------------------

export interface TokenUsage {
  prompt: number;
  completion: number;
  total: number;
}

export interface ModelResult {
  model: string;
  provider: string;
  response: string | null;
  latencyMs: number | null;
  tokens: TokenUsage;
  status: "success" | "error";
  error?: string;
}

export interface EvaluationSummary {
  total: number;
  successful: number;
  failed: number;
  avgLatencyMs: number | null;
  fastestModel: string | null;
}

export interface EvaluationResponse {
  prompt: string;
  modelIds: string[];
  startedAt: string;
  completedAt: string;
  results: ModelResult[];
  summary: EvaluationSummary;
}

export interface Experiment {
  id: string;
  title: string;
  prompt: string;
  model_ids: string[];
  results: ModelResult[];
  summary: EvaluationSummary;
  started_at: string;
  completed_at: string;
  created_at: string;
  ratings?: Rating[];
}

export interface Rating {
  id: string;
  experiment_id: string;
  model_id: string;
  provider: string;
  score: number;
  notes: string | null;
  created_at: string;
}

export interface AvailableModel {
  id: string;
  label: string;
  provider: string;
}

// ----------------------------------------
// Helper
// Central fetch wrapper with error handling.
// All API functions go through this.
// ----------------------------------------
async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(
      errorBody?.error || `Request failed with status ${res.status}`
    );
  }

  return res.json() as Promise<T>;
}

// ----------------------------------------
// GET /api/models
// Fetch all available models across providers.
// Call this in ModelSelector on component mount.
//
// Usage:
//   const { models } = await getAvailableModels();
// ----------------------------------------
export async function getAvailableModels(): Promise<{
  models: AvailableModel[];
}> {
  return apiFetch<{ models: AvailableModel[] }>("/models");
}

// ----------------------------------------
// POST /api/run-evaluation
// Send a prompt to multiple models and get
// back all results with latency + token data.
//
// Usage:
//   const evaluation = await runEvaluation({
//     prompt: "Explain REST vs GraphQL",
//     modelIds: ["mistral-small-latest", "llama-3.3-70b-versatile"]
//   });
// ----------------------------------------
export async function runEvaluation(payload: {
  prompt: string;
  modelIds: string[];
}): Promise<EvaluationResponse> {
  return apiFetch<EvaluationResponse>("/run-evaluation", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ----------------------------------------
// POST /api/save-experiment
// Save a completed evaluation run with
// an optional title.
//
// Usage:
//   const { experiment } = await saveExperiment({
//     title: "REST vs GraphQL Test",
//     ...evaluation
//   });
// ----------------------------------------
export async function saveExperiment(payload: {
  title?: string;
  prompt: string;
  modelIds: string[];
  results: ModelResult[];
  summary: EvaluationSummary;
  startedAt: string;
  completedAt: string;
}): Promise<{ message: string; experiment: Experiment }> {
  return apiFetch<{ message: string; experiment: Experiment }>(
    "/save-experiment",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

// ----------------------------------------
// GET /api/experiments
// Fetch all saved experiments, newest first.
// Supports optional pagination.
//
// Usage:
//   const { experiments, total } = await getExperiments();
//   const { experiments } = await getExperiments({ limit: 5, offset: 10 });
// ----------------------------------------
export async function getExperiments(params?: {
  limit?: number;
  offset?: number;
}): Promise<{ experiments: Experiment[]; total: number; limit: number; offset: number }> {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));

  const qs = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{
    experiments: Experiment[];
    total: number;
    limit: number;
    offset: number;
  }>(`/experiments${qs}`);
}

// ----------------------------------------
// GET /api/experiments/:id
// Fetch a single experiment by ID,
// including all its ratings.
//
// Usage:
//   const { experiment } = await getExperimentById("uuid-here");
// ----------------------------------------
export async function getExperimentById(
  id: string
): Promise<{ experiment: Experiment }> {
  return apiFetch<{ experiment: Experiment }>(`/experiments/${id}`);
}

// ----------------------------------------
// POST /api/rate-response
// Submit a 1–5 score for a specific model
// response within an experiment.
//
// Usage:
//   await rateResponse({
//     experimentId: "uuid-here",
//     modelId: "mistral-small-latest",
//     provider: "mistral",
//     score: 4,
//     notes: "Clear and concise answer"
//   });
// ----------------------------------------
export async function rateResponse(payload: {
  experimentId: string;
  modelId: string;
  provider: string;
  score: number;
  notes?: string;
}): Promise<{ message: string; rating: Rating }> {
  return apiFetch<{ message: string; rating: Rating }>("/rate-response", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}