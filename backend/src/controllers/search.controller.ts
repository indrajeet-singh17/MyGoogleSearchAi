import { Request, Response, NextFunction } from 'express';
import { TavilyService } from '../services/tavily.service';
import { aiOrchestrator } from '../services/ai/aiOrchestrator.service';
import {
  buildAIOnlySearchPrompt,
  buildSearchPrompt,
  parseSearchAnswerResponse,
} from '../utils/promptBuilder';
import { SearchResponse } from '../types';
import { logger } from '../utils/logger';
import { env } from '../config/env';
import { TTLCache } from '../utils/cache';

const searchResponseCache = new TTLCache<SearchResponse>(env.CACHE_TTL_MS, 100);

function writeSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function handleSearch(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  const { query, model, stream } = req.body as {
    query: string;
    model?: string;
    stream?: boolean;
  };

  const normalizedCacheKey = `${(model || 'auto').trim()}::${query.trim().toLowerCase()}`;
  const cachedResponse = searchResponseCache.get(normalizedCacheKey);

  if (cachedResponse) {
    logger.info(`Search cache hit for "${query}" (model: ${model || 'auto'}, stream: ${!!stream})`);
    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      if (cachedResponse.answer) {
        writeSseEvent(res, 'token', { text: cachedResponse.answer });
      }
      writeSseEvent(res, 'done', { ...cachedResponse, cached: true });
      res.end();
      return;
    }
    res.json({ ...cachedResponse, cached: true });
    return;
  }

  logger.info(`Processing search query: "${query}" (model: ${model || 'auto'}, stream: ${!!stream})`);

  // 1. Fetch live web search results via Tavily
  const tavilyOutcome = await TavilyService.searchWithStatus(query);
  const searchResults = tavilyOutcome.results;
  const aiOnly = !tavilyOutcome.ok;

  if (aiOnly) {
    logger.warn(`Tavily unavailable for "${query}": ${tavilyOutcome.error}`);
  } else {
    logger.info(`Tavily returned ${searchResults.length} results for "${query}" in ${Date.now() - startTime}ms`);
  }

  // 2. Build prompt (with or without Tavily sources)
  const { systemPrompt, userPrompt } = aiOnly
    ? buildAIOnlySearchPrompt(query)
    : buildSearchPrompt(query, searchResults);

  // 3. Handle SSE Streaming Response
  if (stream) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientDisconnected = false;
    req.on('close', () => {
      clientDisconnected = true;
    });

    try {
      let fullRawOutput = '';

      const aiResult = await aiOrchestrator.streamCompletion(
        systemPrompt,
        userPrompt,
        model,
        {
          onToken: (token) => {
            if (clientDisconnected) return;
            fullRawOutput += token;
            writeSseEvent(res, 'token', { text: token });
          },
          onReset: () => {
            if (clientDisconnected) return;
            fullRawOutput = '';
            writeSseEvent(res, 'reset', {});
          },
        }
      );

      if (clientDisconnected) return;

      const parsed = parseSearchAnswerResponse(fullRawOutput || aiResult.text);
      const finalData: SearchResponse = {
        answer: parsed.answer,
        sources: searchResults,
        relatedQuestions: parsed.relatedQuestions,
        searchResults,
        provider: aiResult.provider,
        model: aiResult.model,
        aiOnly,
        warning: aiOnly
          ? 'Live web search is currently unavailable. Showing AI-only answer without web sources.'
          : undefined,
      };

      searchResponseCache.set(normalizedCacheKey, finalData);
      logger.info(
        `Search completed (stream) in ${Date.now() - startTime}ms via ${aiResult.provider}:${aiResult.model}`
      );
      writeSseEvent(res, 'done', finalData);
    } catch (err: any) {
      logger.error(`Search stream failed for "${query}": ${err?.message || err}`);

      if (!clientDisconnected) {
        if (searchResults.length > 0) {
          // Graceful fallback: return genuine Tavily results + clear warning
          writeSseEvent(res, 'reset', {});
          const fallbackPayload: SearchResponse = {
            answer: '',
            sources: searchResults,
            relatedQuestions: [],
            searchResults,
            aiOnly: false,
            warning:
              'AI synthesis is temporarily unavailable across all providers. Showing genuine live web search results below.',
          };
          writeSseEvent(res, 'done', fallbackPayload);
        } else {
          writeSseEvent(res, 'error', {
            message:
              err?.message ||
              'Both web search and AI providers are currently unavailable. Please try again.',
          });
        }
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
    return;
  }

  // 4. Handle Non-Streaming JSON Response
  try {
    const aiResult = await aiOrchestrator.generateCompletion(systemPrompt, userPrompt, model);
    const parsed = parseSearchAnswerResponse(aiResult.text);

    const responsePayload: SearchResponse = {
      answer: parsed.answer,
      sources: searchResults,
      relatedQuestions: parsed.relatedQuestions,
      searchResults,
      provider: aiResult.provider,
      model: aiResult.model,
      aiOnly,
      warning: aiOnly
        ? 'Live web search is currently unavailable. Showing AI-only answer without web sources.'
        : undefined,
    };

    searchResponseCache.set(normalizedCacheKey, responsePayload);
    logger.info(
      `Search completed (JSON) in ${Date.now() - startTime}ms via ${aiResult.provider}:${aiResult.model}`
    );
    res.json(responsePayload);
  } catch (err: any) {
    logger.error(`Search JSON failed for "${query}": ${err?.message || err}`);
    if (searchResults.length > 0) {
      const fallbackPayload: SearchResponse = {
        answer: '',
        sources: searchResults,
        relatedQuestions: [],
        searchResults,
        aiOnly: false,
        warning:
          'AI synthesis is temporarily unavailable across all providers. Showing genuine live web search results below.',
      };
      res.json(fallbackPayload);
      return;
    }
    next(err);
  }
}
