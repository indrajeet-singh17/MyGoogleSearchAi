import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export function validateRequestBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const issues = err.issues.map((i) => i.message).join('; ');
        return res.status(400).json({
          error: {
            code: 'INVALID_INPUT',
            message: `Validation failed: ${issues}`,
            retryable: false,
          },
        });
      }
      next(err);
    }
  };
}
