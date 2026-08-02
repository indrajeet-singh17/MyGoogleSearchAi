import express from 'express';
import { corsMiddleware } from './middleware/cors';
import { errorHandler } from './middleware/errorHandler';
import searchRoutes from './routes/search.routes';
import summarizeRoutes from './routes/summarize.routes';
import modelsRoutes from './routes/models.routes';

const app = express();

app.use(corsMiddleware);
app.use(express.json());

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'MoogleSearchEngine Backend API',
  });
});

// API Routes
app.use('/api', searchRoutes);
app.use('/api', summarizeRoutes);
app.use('/api', modelsRoutes);

// Fallback 404 handler
app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested endpoint does not exist.',
      retryable: false,
    },
  });
});

// Central Error Handler
app.use(errorHandler);

export default app;
