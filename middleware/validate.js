// ----------------------------------------
// Validation Middleware
// Reusable validators for each endpoint.
// Each function is an Express middleware —
// it either calls next() to continue or
// returns a 400 with a clear error message.
// ----------------------------------------

// ----------------------------------------
// Validate Run Evaluation
// POST /api/run-evaluation
// ----------------------------------------
export function validateRunEvaluation(req, res, next) {
    const { prompt, modelIds } = req.body;
  
    if (!prompt || typeof prompt !== "string" || prompt.trim() === "") {
      return res.status(400).json({
        error: "Validation failed",
        field: "prompt",
        message: "prompt is required and must be a non-empty string.",
      });
    }
  
    if (!Array.isArray(modelIds) || modelIds.length === 0) {
      return res.status(400).json({
        error: "Validation failed",
        field: "modelIds",
        message: "modelIds must be a non-empty array of model ID strings.",
      });
    }
  
    if (modelIds.length > 10) {
      return res.status(400).json({
        error: "Validation failed",
        field: "modelIds",
        message: "Maximum of 10 models can be selected per evaluation.",
      });
    }
  
    if (prompt.trim().length > 10000) {
      return res.status(400).json({
        error: "Validation failed",
        field: "prompt",
        message: "prompt must not exceed 10,000 characters.",
      });
    }
  
    next();
  }
  
  // ----------------------------------------
  // Validate Save Experiment
  // POST /api/save-experiment
  // ----------------------------------------
  export function validateSaveExperiment(req, res, next) {
    const { prompt, results, modelIds } = req.body;
  
    if (!prompt || typeof prompt !== "string" || prompt.trim() === "") {
      return res.status(400).json({
        error: "Validation failed",
        field: "prompt",
        message: "prompt is required.",
      });
    }
  
    if (!Array.isArray(modelIds) || modelIds.length === 0) {
      return res.status(400).json({
        error: "Validation failed",
        field: "modelIds",
        message: "modelIds must be a non-empty array.",
      });
    }
  
    if (!Array.isArray(results) || results.length === 0) {
      return res.status(400).json({
        error: "Validation failed",
        field: "results",
        message: "results must be a non-empty array.",
      });
    }
  
    next();
  }
  
  // ----------------------------------------
  // Validate Rate Response
  // POST /api/rate-response
  // ----------------------------------------
  export function validateRateResponse(req, res, next) {
    const { experimentId, modelId, provider, score } = req.body;
  
    if (!experimentId || typeof experimentId !== "string") {
      return res.status(400).json({
        error: "Validation failed",
        field: "experimentId",
        message: "experimentId is required and must be a valid UUID string.",
      });
    }
  
    if (!modelId || typeof modelId !== "string") {
      return res.status(400).json({
        error: "Validation failed",
        field: "modelId",
        message: "modelId is required.",
      });
    }
  
    if (!provider || typeof provider !== "string") {
      return res.status(400).json({
        error: "Validation failed",
        field: "provider",
        message: "provider is required.",
      });
    }
  
    if (
      typeof score !== "number" ||
      !Number.isInteger(score) ||
      score < 1 ||
      score > 5
    ) {
      return res.status(400).json({
        error: "Validation failed",
        field: "score",
        message: "score must be an integer between 1 and 5.",
      });
    }
  
    next();
  }
  
  // ----------------------------------------
  // Validate UUID Param
  // Used for routes with :id params
  // e.g. GET /api/experiments/:id
  // ----------------------------------------
  export function validateUUIDParam(req, res, next) {
    const { id } = req.params;
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  
    if (!id || !uuidRegex.test(id)) {
      return res.status(400).json({
        error: "Validation failed",
        field: "id",
        message: "id must be a valid UUID.",
      });
    }
  
    next();
  }