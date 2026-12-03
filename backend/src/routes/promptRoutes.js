import express from 'express';
import {
  generateJsonResponse,
} from '../services/geminiService.js';
import {
  buildQuestionPromptV1,
  buildQuestionPromptV2,
  buildQuestionPromptV3,
  buildEvaluationPromptV1,
  buildEvaluationPromptV2,
  buildEvaluationPromptV3,
} from '../../prompts/interviewPrompts.js';

const router = express.Router();
const supportedVersions = ['v1', 'v2', 'v3'];

const questionSchema = {
  type: 'object',
  properties: {
    question: { type: 'string' },
  },
  required: ['question'],
};

const evaluationSchema = {
  type: 'object',
  properties: {
    score: { type: 'number' },
    parameterScores: {
      type: 'object',
      properties: {
        technicalCorrectness: { type: 'number' },
        conceptualUnderstanding: { type: 'number' },
        clarityOfExplanation: { type: 'number' },
        completeness: { type: 'number' },
      },
      required: [
        'technicalCorrectness',
        'conceptualUnderstanding',
        'clarityOfExplanation',
        'completeness',
      ],
    },
    strengths: { type: 'array', items: { type: 'string' } },
    areasOfImprovement: { type: 'array', items: { type: 'string' } },
    improvedSampleAnswer: { type: 'string' },
  },
  required: [
    'score',
    'parameterScores',
    'strengths',
    'areasOfImprovement',
    'improvedSampleAnswer',
  ],
};

function getVersion(req) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const error = new Error('Request body must be a JSON object');
    error.statusCode = 400;
    throw error;
  }

  const version = body.version || 'v3';

  if (!supportedVersions.includes(version)) {
    const error = new Error('version must be v1, v2, or v3');
    error.statusCode = 400;
    throw error;
  }

  return version;
}

function requireTextFields(body, fields) {
  for (const field of fields) {
    if (typeof body[field] !== 'string' || !body[field].trim()) {
      const error = new Error(`${field} is required and must be a non-empty string`);
      error.statusCode = 400;
      throw error;
    }
  }
}

function createRouteHandler(handler) {
  return async (req, res, next) => {
    try {
      const result = await handler(req);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}

router.post('/prompts/question', createRouteHandler(async (req) => {
  const version = getVersion(req);
  requireTextFields(req.body, ['jobRole']);

  const builders = {
    v1: buildQuestionPromptV1,
    v2: buildQuestionPromptV2,
    v3: buildQuestionPromptV3,
  };
  const prompt = builders[version]({
    ...req.body,
    difficulty: req.body.difficulty || 'medium',
    questionNumber: req.body.questionNumber || 1,
  });
  const result = await generateJsonResponse(prompt, questionSchema);

  if (typeof result.question !== 'string' || !result.question.trim()) {
    const error = new Error('Gemini returned an invalid interview question');
    error.statusCode = 502;
    throw error;
  }

  return { status: 'ok', version, result };
}));

router.post('/prompts/evaluate', createRouteHandler(async (req) => {
  const version = getVersion(req);
  requireTextFields(req.body, ['jobRole', 'question', 'answer']);

  const builders = {
    v1: buildEvaluationPromptV1,
    v2: buildEvaluationPromptV2,
    v3: buildEvaluationPromptV3,
  };
  const prompt = builders[version]({
    ...req.body,
    difficulty: req.body.difficulty || 'medium',
  });
  const result = await generateJsonResponse(prompt, evaluationSchema);

  return { status: 'ok', version, result };
}));

export default router;