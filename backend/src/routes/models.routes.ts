import { Router, Request, Response } from 'express';
import { CURATED_MODELS } from '../config/models';

const router = Router();

router.get('/models', (_req: Request, res: Response) => {
  res.json({ models: CURATED_MODELS });
});

export default router;
