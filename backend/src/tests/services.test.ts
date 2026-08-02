import assert from 'node:assert';
import { TavilyService } from '../services/tavily.service';
import { OpenRouterService } from '../services/openRouter.service';
import { UrlFetchService } from '../services/urlFetch.service';
import { buildSearchPrompt, buildSummarizerPrompt, parseSearchAnswerResponse } from '../utils/promptBuilder';
import { CURATED_MODELS, getModelById } from '../config/models';

async function runTests() {
  console.log('🧪 Starting Phase 3 Backend & Service Unit Tests...\n');

  // 1. Test Model Config Registry
  assert.strictEqual(CURATED_MODELS.length, 6, 'Model list should contain 6 curated models');
  const defaultModel = getModelById();
  assert.strictEqual(defaultModel.id, 'openai/gpt-4o-mini', 'Default model should be GPT-4o mini');
  console.log('✅ Model Registry tests passed.');

  // 2. Test Prompt Builder & Output Parser
  const { systemPrompt, userPrompt } = buildSearchPrompt('Test Query', [
    { title: 'Doc 1', url: 'https://example.com', description: 'Sample snippet', domain: 'example.com' },
  ]);
  assert.ok(systemPrompt.includes('MyGoogleSearchAi Engine'), 'System prompt should describe MyGoogleSearchAi Engine');
  assert.ok(userPrompt.includes('Test Query'), 'User prompt should contain the query string');

  const sampleRaw = `Markdown answer paragraph [1].\n---RELATED_QUESTIONS---\nQuestion A?\nQuestion B?`;
  const parsed = parseSearchAnswerResponse(sampleRaw);
  assert.strictEqual(parsed.answer, 'Markdown answer paragraph [1].', 'Answer parsed correctly');
  assert.strictEqual(parsed.relatedQuestions.length, 2, 'Should parse 2 related questions');
  console.log('✅ Search PromptBuilder & Output Parser tests passed.');

  // 3. Test Summarizer Prompt Builder
  const sumPrompt = buildSummarizerPrompt('https://example.com', 'Example Article', 'Full text content of example article...');
  assert.ok(sumPrompt.systemPrompt.includes('MyGoogleSearchAi URL Summarizer'), 'Summarizer system prompt correct');
  assert.ok(sumPrompt.userPrompt.includes('https://example.com'), 'Summarizer user prompt contains URL');
  console.log('✅ Summarizer PromptBuilder tests passed.');

  // 4. Test UrlFetchService
  const pageData = await UrlFetchService.fetchAndExtract('https://en.wikipedia.org/wiki/Artificial_intelligence');
  assert.ok(pageData.title, 'UrlFetchService returns page title');
  assert.ok(pageData.text, 'UrlFetchService returns page text');
  console.log('✅ UrlFetchService tests passed.');

  // 5. Test Tavily Service
  const searchResults = await TavilyService.search('Quantum Computing');
  assert.ok(Array.isArray(searchResults), 'Tavily search returns array');
  assert.ok(searchResults.length > 0, 'Tavily search returns results');
  console.log('✅ Tavily Search Service tests passed.');

  // 6. Test OpenRouter Service
  const completion = await OpenRouterService.generateCompletion(systemPrompt, userPrompt);
  assert.ok(typeof completion === 'string', 'OpenRouter returns string output');
  console.log('✅ OpenRouter Service tests passed.');

  console.log('\n🎉 ALL PHASE 3 UNIT TESTS PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
