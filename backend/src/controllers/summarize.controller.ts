import { Request, Response, NextFunction } from 'express';
import { UrlFetchService } from '../services/urlFetch.service';
import { OpenRouterService } from '../services/openRouter.service';
import { buildSummarizerPrompt } from '../utils/promptBuilder';
import { SummarizeResponse } from '../types';
import { logger } from '../utils/logger';

export async function handleSummarize(req: Request, res: Response, next: NextFunction) {
  try {
    const { url, model } = req.body as { url: string; model?: string };

    logger.info(`Summarizing URL: "${url}" (model: ${model || 'default'})`);

    const pageData = await UrlFetchService.fetchAndExtract(url);
    const { systemPrompt, userPrompt } = buildSummarizerPrompt(url, pageData.title, pageData.text);

    const rawOutput = await OpenRouterService.generateCompletion(systemPrompt, userPrompt, model);

    let summaryPayload: {
      summary?: string;
      keyTakeaways?: string[];
      importantPoints?: string[];
    } = {};

    try {
      const cleanJson = rawOutput.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
      summaryPayload = JSON.parse(cleanJson);
    } catch {
      summaryPayload = {
        summary: rawOutput,
        keyTakeaways: ['Extracted main article summary above.'],
        importantPoints: ['Refer to original URL source for full text.'],
      };
    }

    const response: SummarizeResponse = {
      summary: summaryPayload.summary || 'Summary unavailable.',
      keyTakeaways: summaryPayload.keyTakeaways || [],
      importantPoints: summaryPayload.importantPoints || [],
      sourceUrl: url,
      sourceTitle: pageData.title,
    };

    res.json(response);
  } catch (err) {
    next(err);
  }
}
