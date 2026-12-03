import test from 'node:test';
import assert from 'node:assert/strict';
import { generateJsonResponse } from '../src/services/geminiService.js';

test('missing Gemini API key returns an explicit configuration error without calling Gemini', async () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    await assert.rejects(
      generateJsonResponse('Test prompt', { type: 'object', properties: {} }),
      (error) => {
        assert.equal(error.statusCode, 503);
        assert.equal(error.expose, true);
        assert.match(error.message, /GEMINI_API_KEY/);
        return true;
      },
    );
  } finally {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  }
});
