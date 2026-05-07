import { Router } from "express";

// -- Controllers --
import {
  runEvaluationHandler,
  saveExperimentHandler,
  getExperimentsHandler,
  getExperimentByIdHandler,
  rateResponseHandler,
  getModelsHandler,
} from "../controllers/evalController.js";

import {
  getDashboardStats,
  getLeaderboard,
  getRecentExperiments,
} from "../controllers/dashboardController.js";

// -- Validation Middleware --
import {
  validateRunEvaluation,
  validateSaveExperiment,
  validateRateResponse,
  validateUUIDParam,
} from "../middleware/validate.js";

const router = Router();

// ----------------------------------------
// Model Discovery
// GET /api/models
// Returns all available models across
// all providers. Called by ModelSelector
// on component mount.
// ----------------------------------------
router.get("/models", getModelsHandler);

// ----------------------------------------
// Evaluation
// POST /api/run-evaluation
// Fires prompt across all selected models
// in parallel. Validated before handler.
// ----------------------------------------
router.post(
  "/run-evaluation",
  validateRunEvaluation,
  runEvaluationHandler
);

// ----------------------------------------
// Experiments
// POST /api/save-experiment  → Save a completed run
// GET  /api/experiments      → List all (paginated)
// GET  /api/experiments/:id  → Single experiment + ratings
// ----------------------------------------
router.post(
  "/save-experiment",
  validateSaveExperiment,
  saveExperimentHandler
);

router.get("/experiments", getExperimentsHandler);

router.get(
  "/experiments/:id",
  validateUUIDParam,
  getExperimentByIdHandler
);

// ----------------------------------------
// Ratings
// POST /api/rate-response
// Save or update a 1–5 score for a
// model response within an experiment.
// ----------------------------------------
router.post(
  "/rate-response",
  validateRateResponse,
  rateResponseHandler
);

// ----------------------------------------
// Dashboard
// GET /api/dashboard/stats       → 4 stat cards
// GET /api/dashboard/recent      → Recent experiments list
// GET /api/dashboard/leaderboard → Model usage + ranking
// ----------------------------------------
router.get("/dashboard/stats", getDashboardStats);
router.get("/dashboard/recent", getRecentExperiments);
router.get("/dashboard/leaderboard", getLeaderboard);

export default router;