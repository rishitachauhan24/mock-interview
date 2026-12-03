import { GoogleGenAI } from '@google/genai';

let geminiClient;

const connectionTestSchema = {
  type: 'object',
  properties: {
    connected: { type: 'boolean' },
    message: { type: 'string' },
  },
  required: ['connected', 'message'],
};

function createServiceError(message, statusCode, expose = false) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.expose = expose;
  return error;
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw createServiceError(
      'Gemini API is not configured. Add GEMINI_API_KEY to backend/.env.',
      503,
      true,
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }

  return geminiClient;
}

async function generateJsonResponse(prompt, responseJsonSchema) {
  if (typeof prompt !== 'string' || !prompt.trim()) {
    throw createServiceError('A non-empty prompt is required', 400);
  }

  if (!responseJsonSchema || typeof responseJsonSchema !== 'object') {
    throw createServiceError('A JSON response schema is required', 400);
  }

  let response;

  try {
    response = await getGeminiClient().models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: `Return only JSON that matches the requested schema. Do not include markdown or extra text.\n\n${prompt.trim()}`,
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema,
      },
    });
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    console.error('Gemini API request failed:', error.name || 'UnknownError');
    console.error('Gemini error details:', error.message);
    throw createServiceError('Gemini API request failed. Check the key, model, quota, and network.', 502);
  }

  const responseText = response.text?.trim();

  if (!responseText) {
    throw createServiceError('Gemini returned an empty response', 502);
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw createServiceError('Gemini returned invalid JSON', 502);
  }
}

async function testGeminiConnection() {
  const result = await generateJsonResponse(
    'This is a connection test. Set connected to true and message to "Gemini API connection successful".',
    connectionTestSchema,
  );

  if (result.connected !== true || typeof result.message !== 'string' || !result.message.trim()) {
    throw createServiceError('Gemini returned an unexpected connection-test response', 502);
  }

  return result;
}

export {
  generateJsonResponse,
  testGeminiConnection,
};