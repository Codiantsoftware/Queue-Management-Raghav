const { z } = require('zod');

// Job creation schema
const createJobSchema = z.object({
  type: z.enum(['text-generation', 'image-generation', 'video-generation', 'model-finetuning']),
  brand: z.enum(['Brand1', 'Brand2', 'Brand3']),
  payload: z.object({}).passthrough(), // Allow any payload structure
  priority: z.number().min(0).max(10).optional(),
  delay: z.number().min(0).optional(),
  webhookUrl: z.string().url().optional(),
});

// Job action schema (cancel/retry)
const jobActionSchema = z.object({
  type: z.enum(['text-generation', 'image-generation', 'video-generation', 'model-finetuning']),
  jobId: z.string(),
});

// Validation middleware
function validateJobCreation(req, res, next) {
  try {
    const validatedData = createJobSchema.parse(req.body);
    req.validatedData = validatedData;
    next();
  } catch (error) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.errors
    });
  }
}

function validateJobAction(req, res, next) {
  try {
    const validatedData = jobActionSchema.parse(req.body);
    req.validatedData = validatedData;
    next();
  } catch (error) {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.errors
    });
  }
}

// Brand validation middleware
function validateBrand(req, res, next) {
  const brand = req.params.brand || req.query.brand;
  if (!brand || !['Brand1', 'Brand2', 'Brand3'].includes(brand)) {
    return res.status(400).json({
      error: 'Invalid brand. Must be one of: Brand1, Brand2, Brand3'
    });
  }
  req.brand = brand;
  next();
}

module.exports = {
  validateJobCreation,
  validateJobAction,
  validateBrand,
  createJobSchema,
  jobActionSchema,
};
