import { Request, Response, NextFunction } from 'express';
import { UrlFetchService } from '../services/urlFetch.service';
import { aiOrchestrator } from '../services/ai/aiOrchestrator.service';
import { buildSummarizerPrompt } from '../utils/promptBuilder';
import { SummarizeResponse } from '../types';
import { logger } from '../utils/logger';

export async function handleSummarize(req: Request, res: Response, next: NextFunction) {
  try {
    const { url, model } = req.body as { url: string; model?: string };

    logger.info(`Summarizing URL: "${url}" (model: ${model || 'auto'})`);

    const pageData = await UrlFetchService.fetchAndExtract(url);
    const { systemPrompt, userPrompt } = buildSummarizerPrompt(url, pageData.title, pageData.text);

    const aiResult = await aiOrchestrator.generateCompletion(systemPrompt, userPrompt, model);

    let summaryPayload: {
      summary?: string;
      keyTakeaways?: string[];
      importantPoints?: string[];
    } = {};

    try {
      const cleanJson = aiResult.text.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
      summaryPayload = JSON.parse(cleanJson);
    } catch {
      summaryPayload = {
        summary: aiResult.text,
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
      provider: aiResult.provider,
      model: aiResult.model,
    };

    res.json(response);
  } catch (err) {
    next(err);
  }
}
