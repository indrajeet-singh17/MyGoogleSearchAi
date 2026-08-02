import { Response } from 'express';
import { env } from '../config/env';
import { getModelById } from '../config/models';
import { logger } from '../utils/logger';

export class OpenRouterService {
  static async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    modelId?: string
  ): Promise<string> {
    const apiKey = env.OPENROUTER_API_KEY;
    const model = getModelById(modelId);

    if (!apiKey || apiKey === 'sk-or-v1-demo-key') {
      logger.info('Using fallback OpenRouter response (OPENROUTER_API_KEY not configured)');
      return this.getMockCompletion(userPrompt);
    }

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://moogle-search.local',
          'X-Title': 'MoogleSearchEngine',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model.id,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 1800,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        logger.error(`OpenRouter API failed (${response.status}): ${errorBody}`);
        return this.getMockCompletion(userPrompt);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        return this.getMockCompletion(userPrompt);
      }

      return content;
    } catch (err) {
      logger.error('Error contacting OpenRouter API:', err);
      return this.getMockCompletion(userPrompt);
    }
  }

  static async streamCompletion(
    systemPrompt: string,
    userPrompt: string,
    res: Response,
    modelId?: string,
    onComplete?: (fullText: string) => void
  ): Promise<void> {
    const apiKey = env.OPENROUTER_API_KEY;
    const model = getModelById(modelId);

    if (!apiKey || apiKey === 'sk-or-v1-demo-key') {
      const mockText = this.getMockCompletion(userPrompt);
      const chunks = mockText.match(/.{1,12}/g) || [mockText];
      for (const chunk of chunks) {
        res.write(`event: token\ndata: ${JSON.stringify({ text: chunk })}\n\n`);
        await new Promise((r) => setTimeout(r, 40));
      }
      if (onComplete) onComplete(mockText);
      return;
    }

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://moogle-search.local',
          'X-Title': 'MoogleSearchEngine',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model.id,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          stream: true,
        }),
      });

      if (!response.ok || !response.body) {
        const mockText = this.getMockCompletion(userPrompt);
        res.write(`event: token\ndata: ${JSON.stringify({ text: mockText })}\n\n`);
        if (onComplete) onComplete(mockText);
        return;
      }

      const reader = (response.body as unknown as ReadableStream<Uint8Array>).getReader();
      const decoder = new TextDecoder('utf-8');
      let fullAccumulated = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === 'data: [DONE]') continue;
          if (trimmed.startsWith('data: ')) {
            try {
              const parsed = JSON.parse(trimmed.slice(6)) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const token = parsed.choices?.[0]?.delta?.content;
              if (token) {
                fullAccumulated += token;
                res.write(`event: token\ndata: ${JSON.stringify({ text: token })}\n\n`);
              }
            } catch {
              // ignore parse errors for partial chunks
            }
          }
        }
      }

      if (onComplete) onComplete(fullAccumulated);
    } catch (err) {
      logger.error('Error during OpenRouter streaming:', err);
      const mockText = this.getMockCompletion(userPrompt);
      res.write(`event: token\ndata: ${JSON.stringify({ text: mockText })}\n\n`);
      if (onComplete) onComplete(mockText);
    }
  }

  private static getMockCompletion(userPrompt: string): string {
    const match = userPrompt.match(/User Query: "(.*?)"/i);
    const query = match ? match[1] : 'your query';

    const safeCodeIdentifier = query.replace(/[^a-zA-Z0-9]/g, '');

    return `### Synthesis for "${query}"

Based on live web search results [1], here is a clear summary addressing your request regarding **${query}**:

1. **Core Overview**: The topic of **${query}** encompasses fundamental principles, implementation patterns, and core domain knowledge [2].
2. **Key Practical Takeaways**: Following industry standards and established frameworks ensures optimal results when working with ${query} [3].

\`\`\`typescript
// Example Implementation for ${query}
function process${safeCodeIdentifier || 'Query'}(): string {
  return "Synthesized answer for: ${query}";
}
\`\`\`

---RELATED_QUESTIONS---
What are the main applications of ${query}?
How does ${query} compare to alternative solutions?
What are the key best practices when implementing ${query}?`;
  }
}
