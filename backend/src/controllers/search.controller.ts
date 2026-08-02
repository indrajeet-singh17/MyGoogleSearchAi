import { Request, Response, NextFunction } from 'express';
import { TavilyService } from '../services/tavily.service';
import { OpenRouterService } from '../services/openRouter.service';
import { buildSearchPrompt, parseSearchAnswerResponse } from '../utils/promptBuilder';
import { SearchResponse } from '../types';
import { logger } from '../utils/logger';

export async function handleSearch(req: Request, res: Response, next: NextFunction) {
  try {
    const { query, model, stream } = req.body as {
      query: string;
      model?: string;
      stream?: boolean;
    };

    logger.info(`Processing search query: "${query}" (model: ${model || 'default'}, stream: ${!!stream})`);

    // 1. Fetch web search results via Tavily
    const searchResults = await TavilyService.search(query);

    // 2. Build prompt
    const { systemPrompt, userPrompt } = buildSearchPrompt(query, searchResults);

    // 3. Handle SSE Streaming Response
    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      let fullRawOutput = '';

      await OpenRouterService.streamCompletion(
        systemPrompt,
        userPrompt,
        res,
        model,
        (accumulatedText) => {
          fullRawOutput = accumulatedText;
        }
      );

      const parsed = parseSearchAnswerResponse(fullRawOutput);

      const finalData: SearchResponse = {
        answer: parsed.answer,
        sources: searchResults,
        relatedQuestions: parsed.relatedQuestions,
        searchResults,
      };

      res.write(`event: done\ndata: ${JSON.stringify(finalData)}\n\n`);
      res.end();
      return;
    }

    // 4. Handle Non-Streaming JSON Response
    const rawOutput = await OpenRouterService.generateCompletion(systemPrompt, userPrompt, model);
    const parsed = parseSearchAnswerResponse(rawOutput);

    const responsePayload: SearchResponse = {
      answer: parsed.answer,
      sources: searchResults,
      relatedQuestions: parsed.relatedQuestions,
      searchResults,
    };

    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
}
