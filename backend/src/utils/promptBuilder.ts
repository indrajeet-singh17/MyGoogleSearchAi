import { SearchResult } from '../types';

export function buildSearchPrompt(query: string, results: SearchResult[]): {
  systemPrompt: string;
  userPrompt: string;
} {
  const systemPrompt = `You are IntelliSearch AI Engine, a fast, accurate, and objective AI assistant.
Your goal is to synthesize an informative answer based strictly on the provided web search results.

Formatting Rules:
1. Provide a well-structured, clear Markdown answer. For code-related queries, always include properly fenced code blocks with explicit language tags (e.g. typescript, python, html) and clear prose explanations alongside the code.
2. Cite search sources inline using bracketed numbers corresponding to the source index, e.g., [1], [2].
3. Maintain an objective, concise, and helpful tone.
4. At the very end of your response, output a section starting with "---RELATED_QUESTIONS---" followed by 3 to 5 follow-up queries that the user might naturally ask next, one per line. Do not prefix them with numbers or bullets in that section.`;

  const contextText = results
    .map(
      (r, idx) =>
        `Source [${idx + 1}]:\nTitle: ${r.title}\nDomain: ${r.domain}\nURL: ${r.url}\nSnippet: ${r.description}\n`
    )
    .join('\n---\n');

  const userPrompt = `User Query: "${query}"\n\nWeb Search Context:\n${contextText}\n\nPlease generate the comprehensive answer and related follow-up questions per the instructions.`;

  return { systemPrompt, userPrompt };
}

export function buildAIOnlySearchPrompt(query: string): {
  systemPrompt: string;
  userPrompt: string;
} {
  const systemPrompt = `You are Intelli-Search AI, a fast, accurate, and objective AI assistant.
Live web search is temporarily unavailable for this request.

Rules:
1. Start your response with a brief note: "> **Note:** Live web search is currently unavailable. This answer is generated from AI knowledge without live web sources."
2. Provide a clear, well-structured Markdown answer. Do NOT fabricate or invent URLs or [1], [2] web citations.
3. At the very end of your response, output a section starting with "---RELATED_QUESTIONS---" followed by 3 follow-up queries, one per line without numbers or bullets.`;

  const userPrompt = `User Query: "${query}"\n\nPlease provide an accurate AI-only answer without fabricating web sources.`;

  return { systemPrompt, userPrompt };
}

export function parseSearchAnswerResponse(rawOutput: string): {
  answer: string;
  relatedQuestions: string[];
} {
  const parts = rawOutput.split('---RELATED_QUESTIONS---');
  const answer = parts[0].trim();
  let relatedQuestions: string[] = [];

  if (parts.length > 1) {
    relatedQuestions = parts[1]
      .split('\n')
      .map((q) => q.replace(/^[0-9+*.-]\s*/, '').trim())
      .filter((q) => q.length > 3);
  }

  if (relatedQuestions.length === 0) {
    relatedQuestions = [
      'What are the key details and context behind this topic?',
      'How does this compare to alternative approaches?',
      'Can you explain this with a practical example?',
    ];
  }

  return { answer, relatedQuestions: relatedQuestions.slice(0, 5) };
}

export function buildSummarizerPrompt(url: string, pageTitle: string, pageText: string): {
  systemPrompt: string;
  userPrompt: string;
} {
  const systemPrompt = `You are IntelliSearch AI URL Summarizer. Your job is to extract, distill, and summarize key insights from web articles.

Response Format Requirements:
Output valid JSON in the following structure:
{
  "summary": "Detailed overall summary in Markdown format...",
  "keyTakeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"],
  "importantPoints": ["Important point A", "Important point B", "Important point C"]
}
Ensure the JSON is strictly valid with proper escaping. Do not wrap in backticks.`;

  const userPrompt = `Target URL: ${url}
Title: ${pageTitle}

Extracted Content:
${pageText}`;

  return { systemPrompt, userPrompt };
}
