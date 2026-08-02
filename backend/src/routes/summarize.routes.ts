import { Router } from 'express';
import { z } from 'zod';
import { handleSummarize } from '../controllers/summarize.controller';
import { validateRequestBody } from '../middleware/validateRequest';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

const summarizeSchema = z.object({
  url: z.string().url('Invalid URL format'),
  model: z.string().optional(),
});

router.post('/summarize', apiRateLimiter, validateRequestBody(summarizeSchema), handleSummarize);

export default router;
