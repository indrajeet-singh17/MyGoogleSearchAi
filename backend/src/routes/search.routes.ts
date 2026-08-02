import { Router } from 'express';
import { z } from 'zod';
import { handleSearch } from '../controllers/search.controller';
import { validateRequestBody } from '../middleware/validateRequest';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

const searchSchema = z.object({
  query: z.string().min(1, 'Query cannot be empty').max(500, 'Query too long'),
  model: z.string().optional(),
  stream: z.boolean().optional(),
});

router.post('/search', apiRateLimiter, validateRequestBody(searchSchema), handleSearch);

export default router;
