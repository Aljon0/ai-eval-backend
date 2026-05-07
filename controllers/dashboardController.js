import supabase from "../config/supabase.js";

// ----------------------------------------
// GET /api/dashboard/stats
// Powers the 4 stat cards on the Dashboard:
//   - Total Runs
//   - Models Used
//   - Avg Latency
//   - Total Evaluations (model responses)
//
// Response:
// {
//   totalRuns:        number,
//   modelsUsed:       number,
//   avgLatencyMs:     number,
//   totalEvaluations: number
// }
// ----------------------------------------
export async function getDashboardStats(req, res) {
  try {
    // -- Total experiments (runs) saved --
    const { count: totalRuns, error: runsError } = await supabase
      .from("experiments")
      .select("*", { count: "exact", head: true });

    if (runsError) throw runsError;

    // -- All experiments with results + summary --
    const { data: experiments, error: expError } = await supabase
      .from("experiments")
      .select("model_ids, results, summary");

    if (expError) throw expError;

    // -- Models Used --
    // Count unique model IDs across all experiments
    const uniqueModels = new Set();
    experiments.forEach((exp) => {
      (exp.model_ids || []).forEach((id) => uniqueModels.add(id));
    });
    const modelsUsed = uniqueModels.size;

    // -- Avg Latency --
    // Average of per-experiment avgLatencyMs from summary
    const latencyValues = experiments
      .map((exp) => exp.summary?.avgLatencyMs)
      .filter((v) => typeof v === "number" && v > 0);

    const avgLatencyMs =
      latencyValues.length > 0
        ? Math.round(
            latencyValues.reduce((sum, v) => sum + v, 0) / latencyValues.length
          )
        : 0;

    // -- Total Evaluations --
    // Total number of individual model responses across all experiments
    const totalEvaluations = experiments.reduce((sum, exp) => {
      return sum + (Array.isArray(exp.results) ? exp.results.length : 0);
    }, 0);

    return res.status(200).json({
      totalRuns: totalRuns ?? 0,
      modelsUsed,
      avgLatencyMs,
      totalEvaluations,
    });
  } catch (err) {
    console.error("[getDashboardStats] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// GET /api/dashboard/leaderboard
// Powers the Model Usage chart and ranking.
// Aggregates usage count, avg latency,
// avg rating, and success rate per model.
//
// Response:
// {
//   leaderboard: [
//     {
//       modelId:       string,
//       provider:      string,
//       label:         string,
//       usageCount:    number,
//       avgLatencyMs:  number,
//       avgScore:      number | null,
//       successRate:   number,  (0–100 percent)
//     },
//     ...
//   ]
// }
// ----------------------------------------
export async function getLeaderboard(req, res) {
  try {
    // -- Fetch all experiments with results --
    const { data: experiments, error: expError } = await supabase
      .from("experiments")
      .select("results");

    if (expError) throw expError;

    // -- Fetch all ratings --
    const { data: ratings, error: ratingsError } = await supabase
      .from("ratings")
      .select("model_id, score");

    if (ratingsError) throw ratingsError;

    // ----------------------------------------
    // Aggregate stats per model
    // from all experiment results
    // ----------------------------------------
    const modelMap = {};

    experiments.forEach((exp) => {
      (exp.results || []).forEach((result) => {
        const { model, provider, latencyMs, status } = result;
        if (!model) return;

        if (!modelMap[model]) {
          modelMap[model] = {
            modelId: model,
            provider: provider ?? "unknown",
            usageCount: 0,
            totalLatency: 0,
            latencyCount: 0,
            successCount: 0,
            failCount: 0,
            scores: [],
          };
        }

        modelMap[model].usageCount += 1;

        if (status === "success") {
          modelMap[model].successCount += 1;
          if (typeof latencyMs === "number") {
            modelMap[model].totalLatency += latencyMs;
            modelMap[model].latencyCount += 1;
          }
        } else {
          modelMap[model].failCount += 1;
        }
      });
    });

    // ----------------------------------------
    // Attach ratings to each model
    // ----------------------------------------
    ratings.forEach(({ model_id, score }) => {
      if (modelMap[model_id]) {
        modelMap[model_id].scores.push(score);
      }
    });

    // ----------------------------------------
    // Format final leaderboard array
    // Sorted by usage count descending
    // ----------------------------------------
    const leaderboard = Object.values(modelMap)
      .map((m) => {
        const avgLatencyMs =
          m.latencyCount > 0
            ? Math.round(m.totalLatency / m.latencyCount)
            : null;

        const avgScore =
          m.scores.length > 0
            ? parseFloat(
                (m.scores.reduce((a, b) => a + b, 0) / m.scores.length).toFixed(1)
              )
            : null;

        const successRate =
          m.usageCount > 0
            ? parseFloat(
                ((m.successCount / m.usageCount) * 100).toFixed(1)
              )
            : 0;

        return {
          modelId: m.modelId,
          provider: m.provider,
          usageCount: m.usageCount,
          avgLatencyMs,
          avgScore,
          successRate,
        };
      })
      .sort((a, b) => b.usageCount - a.usageCount);

    return res.status(200).json({ leaderboard });
  } catch (err) {
    console.error("[getLeaderboard] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}

// ----------------------------------------
// GET /api/dashboard/recent
// Returns the 5 most recent experiments
// for the Recent Experiments section
// on the dashboard. Lightweight — no results
// blob, just metadata.
//
// Response:
// {
//   experiments: [
//     {
//       id, title, prompt,
//       model_ids, summary, created_at
//     }
//   ]
// }
// ----------------------------------------
export async function getRecentExperiments(req, res) {
  try {
    const { data, error } = await supabase
      .from("experiments")
      .select("id, title, prompt, model_ids, summary, created_at")
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) throw error;

    return res.status(200).json({ experiments: data });
  } catch (err) {
    console.error("[getRecentExperiments] Error:", err.message);
    return res.status(500).json({ error: err.message });
  }
}