import assert from 'node:assert';
import {
  buildAIOnlySearchPrompt,
  buildSearchPrompt,
  buildSummarizerPrompt,
  parseSearchAnswerResponse,
} from '../utils/promptBuilder';
import { CURATED_MODELS, getModelById } from '../config/models';
import { AIOrchestratorService } from '../services/ai/aiOrchestrator.service';
import { AIProvider, ProviderError } from '../services/ai/types';
import { TTLCache } from '../utils/cache';

async function runTests() {
  console.log('🧪 Starting Backend & Multi-Provider Fallback Unit Tests...\n');

  // 1. Model Registry
  assert.ok(CURATED_MODELS.length >= 6, 'Model list should contain curated models');
  assert.strictEqual(getModelById().id, 'auto', 'Default model should be auto');
  assert.strictEqual(
    getModelById('google/gemini-flash-1.5').id,
    'auto',
    'Retired model IDs should safely fall back to auto'
  );
  console.log('✅ Model Registry tests passed.');

  // 2. Prompt Builder & Output Parser
  const { systemPrompt, userPrompt } = buildSearchPrompt('Test Query', [
    { title: 'Doc 1', url: 'https://example.com', description: 'Sample snippet', domain: 'example.com' },
  ]);
  assert.ok(systemPrompt.includes('IntelliSearch AI Engine'), 'System prompt should describe engine');
  assert.ok(userPrompt.includes('Test Query'), 'User prompt should contain the query string');

  const aiOnlyPrompt = buildAIOnlySearchPrompt('Test Query');
  assert.ok(aiOnlyPrompt.systemPrompt.includes('Live web search is currently unavailable'), 'AI-only prompt warns about missing search');

  const sampleRaw = `Markdown answer paragraph [1].\n---RELATED_QUESTIONS---\nQuestion A?\nQuestion B?`;
  const parsed = parseSearchAnswerResponse(sampleRaw);
  assert.strictEqual(parsed.answer, 'Markdown answer paragraph [1].', 'Answer parsed correctly');
  assert.strictEqual(parsed.relatedQuestions.length, 2, 'Should parse 2 related questions');
  console.log('✅ PromptBuilder & Output Parser tests passed.');

  // 3. Summarizer Prompt Builder
  const sumPrompt = buildSummarizerPrompt('https://example.com', 'Example Article', 'Full text content...');
  assert.ok(sumPrompt.systemPrompt.includes('IntelliSearch AI URL Summarizer'), 'Summarizer system prompt correct');
  assert.ok(sumPrompt.userPrompt.includes('https://example.com'), 'Summarizer user prompt contains URL');
  console.log('✅ Summarizer PromptBuilder tests passed.');

  // 4. TTL Cache
  const cache = new TTLCache<string>(50, 2);
  cache.set('k1', 'v1');
  cache.set('k2', 'v2');
  assert.strictEqual(cache.get('k1'), 'v1');
  cache.set('k3', 'v3'); // evicts oldest (k1)
  assert.strictEqual(cache.get('k1'), undefined);
  assert.strictEqual(cache.get('k3'), 'v3');
  await new Promise((r) => setTimeout(r, 70));
  assert.strictEqual(cache.get('k3'), undefined, 'Cache entry should expire after TTL');
  console.log('✅ TTL Cache tests passed.');

  // 5. Controlled Failure & Fallback Tests (Groq -> Gemini -> OpenRouter)
  const makeProvider = (
    name: 'groq' | 'gemini' | 'openrouter',
    configured: boolean,
    genImpl: () => Promise<string>,
    streamImpl: (onToken: (t: string) => void) => Promise<string>
  ): AIProvider => ({
    name,
    isConfigured: () => configured,
    generateCompletion: async () => genImpl(),
    streamCompletion: async (opts) => streamImpl(opts.onToken),
  });

  // 5a. Groq rate limit (429) -> Gemini succeeds
  {
    const orch = new AIOrchestratorService({
      groq: makeProvider(
        'groq',
        true,
        async () => {
          throw new ProviderError('groq', 'HTTP_429', 'Rate limit exceeded', { status: 429, retryable: true });
        },
        async () => ''
      ),
      gemini: makeProvider(
        'gemini',
        true,
        async () => 'Gemini fallback answer',
        async () => 'Gemini fallback answer'
      ),
      openrouter: makeProvider(
        'openrouter',
        true,
        async () => 'OpenRouter answer',
        async () => 'OpenRouter answer'
      ),
    });

    const result = await orch.generateCompletion('sys', 'usr', 'auto', 10000);
    assert.strictEqual(result.provider, 'gemini', 'Should fall back from Groq 429 to Gemini');
    assert.strictEqual(result.fallbackUsed, true);
    assert.strictEqual(result.text, 'Gemini fallback answer');
  }

  // 5b. Unconfigured Groq & Gemini -> skipped -> OpenRouter succeeds
  {
    const orch = new AIOrchestratorService({
      groq: makeProvider('groq', false, async () => { throw new Error('Should not be called'); }, async () => ''),
      gemini: makeProvider('gemini', false, async () => { throw new Error('Should not be called'); }, async () => ''),
      openrouter: makeProvider('openrouter', true, async () => 'OpenRouter backup answer', async () => ''),
    });

    const plan = orch.buildExecutionPlan('auto');
    assert.ok(plan.every((p) => p.provider.name === 'openrouter'), 'Unconfigured providers must be skipped');
    const result = await orch.generateCompletion('sys', 'usr', 'auto', 10000);
    assert.strictEqual(result.provider, 'openrouter');
  }

  // 5c. Interrupted streaming -> onReset called, no mixed answers
  {
    let resetCount = 0;
    let streamed = '';
    const orch = new AIOrchestratorService({
      groq: makeProvider(
        'groq',
        true,
        async () => '',
        async (onToken) => {
          onToken('Partial groq output ');
          throw new ProviderError('groq', 'TIMEOUT', 'Stream interrupted mid-way', { retryable: true });
        }
      ),
      gemini: makeProvider(
        'gemini',
        true,
        async () => '',
        async (onToken) => {
          onToken('Clean Gemini answer');
          return 'Clean Gemini answer';
        }
      ),
      openrouter: makeProvider('openrouter', true, async () => '', async () => ''),
    });

    const result = await orch.streamCompletion('sys', 'usr', 'auto', {
      onToken: (t) => {
        streamed += t;
      },
      onReset: () => {
        resetCount++;
        streamed = '';
      },
    });

    assert.ok(resetCount >= 1, 'onReset must be called when mid-stream failure occurs');
    assert.strictEqual(streamed, 'Clean Gemini answer', 'Streamed text must not mix providers');
    assert.strictEqual(result.provider, 'gemini');
  }

  // 5d. All providers fail -> throws without infinite loop
  {
    const orch = new AIOrchestratorService({
      groq: makeProvider('groq', true, async () => { throw new ProviderError('groq', 'HTTP_401', 'Invalid key'); }, async () => ''),
      gemini: makeProvider('gemini', true, async () => { throw new ProviderError('gemini', 'EMPTY_RESPONSE', 'Empty'); }, async () => ''),
      openrouter: makeProvider('openrouter', true, async () => { throw new ProviderError('openrouter', 'TIMEOUT', 'Timeout'); }, async () => ''),
    });

    await assert.rejects(
      () => orch.generateCompletion('sys', 'usr', 'auto', 10000),
      /Timeout/,
      'Should throw final provider error when all fail'
    );
  }
  console.log('✅ Multi-Provider Fallback & Streaming Reset tests passed.');

  console.log('\n🎉 ALL UNIT TESTS PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
