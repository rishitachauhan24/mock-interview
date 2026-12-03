import {
  buildEvaluationPromptV3,
  buildQuestionPromptV3,
} from '../../prompts/interviewPrompts.js';
import {
  generateJsonResponse,
} from '../services/geminiService.js';

const supportedJobRoles = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Python Developer',
  'Java Developer',
];

const supportedDifficulties = ['Easy', 'Medium', 'Hard'];

const questionResponseSchema = {
  type: 'object',
  properties: {
    question: {
      type: 'string',
      description: 'One interview question for the selected job role.',
    },
  },
  required: ['question'],
};

const evaluationResponseSchema = {
  type: 'object',
  properties: {
    score: { type: 'number', minimum: 0, maximum: 10 },
    parameterScores: {
      type: 'object',
      properties: {
        technicalCorrectness: { type: 'number', minimum: 0, maximum: 10 },
        conceptualUnderstanding: { type: 'number', minimum: 0, maximum: 10 },
        clarityOfExplanation: { type: 'number', minimum: 0, maximum: 10 },
        completeness: { type: 'number', minimum: 0, maximum: 10 },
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

function createValidationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createValidationError('Request body must be a JSON object');
  }

  const { jobRole, difficulty, questionNumber, previousPerformance } = body;

  if (!supportedJobRoles.includes(jobRole)) {
    throw createValidationError(`jobRole must be one of: ${supportedJobRoles.join(', ')}`);
  }

  if (!supportedDifficulties.includes(difficulty)) {
    throw createValidationError(`difficulty must be one of: ${supportedDifficulties.join(', ')}`);
  }

  if (!Number.isInteger(questionNumber) || questionNumber < 1) {
    throw createValidationError('questionNumber must be a positive integer');
  }

  if (
    previousPerformance === null
    || typeof previousPerformance !== 'object'
    || Array.isArray(previousPerformance)
  ) {
    throw createValidationError('previousPerformance must be a JSON object');
  }
}

function validateEvaluationRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createValidationError('Request body must be a JSON object');
  }

  const { jobRole, difficulty, question, studentAnswer } = body;

  if (!supportedJobRoles.includes(jobRole)) {
    throw createValidationError(`jobRole must be one of: ${supportedJobRoles.join(', ')}`);
  }

  if (!supportedDifficulties.includes(difficulty)) {
    throw createValidationError(`difficulty must be one of: ${supportedDifficulties.join(', ')}`);
  }

  for (const [field, value] of Object.entries({ question, studentAnswer })) {
    if (typeof value !== 'string' || !value.trim()) {
      throw createValidationError(`${field} is required and must be a non-empty string`);
    }
  }
}

function isValidScore(score) {
  return typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 10;
}

function validateEvaluationResult(result) {
  const parameterScores = result?.parameterScores;
  const scoreFields = [
    'technicalCorrectness',
    'conceptualUnderstanding',
    'clarityOfExplanation',
    'completeness',
  ];

  if (!isValidScore(result?.score) || !parameterScores || typeof parameterScores !== 'object') {
    const error = new Error('Gemini returned invalid evaluation scores');
    error.statusCode = 502;
    throw error;
  }

  if (scoreFields.some((field) => !isValidScore(parameterScores[field]))) {
    const error = new Error('Gemini returned a score outside the 0 to 10 range');
    error.statusCode = 502;
    throw error;
  }

  if (
    !Array.isArray(result.strengths)
    || !result.strengths.every((item) => typeof item === 'string')
    || !Array.isArray(result.areasOfImprovement)
    || !result.areasOfImprovement.every((item) => typeof item === 'string')
    || typeof result.improvedSampleAnswer !== 'string'
    || !result.improvedSampleAnswer.trim()
  ) {
    const error = new Error('Gemini returned an incomplete evaluation response');
    error.statusCode = 502;
    throw error;
  }
}

function calculateEvaluationScore(parameterScores) {
  const scores = [
    parameterScores.technicalCorrectness,
    parameterScores.conceptualUnderstanding,
    parameterScores.clarityOfExplanation,
    parameterScores.completeness,
  ];

  return Number((scores.reduce((total, score) => total + score, 0) / scores.length).toFixed(1));
}

async function generateInterviewQuestion(req, res, next) {
  try {
    const body = req.body;
    validateRequest(body);

    const prompt = buildQuestionPromptV3({
      jobRole: body.jobRole,
      difficulty: body.difficulty,
      questionNumber: body.questionNumber,
      previousPerformance: body.previousPerformance,
      previousQuestions: [],
    });

    const result = await generateJsonResponse(prompt, questionResponseSchema);

    if (typeof result.question !== 'string' || !result.question.trim()) {
      const error = new Error('Gemini returned an invalid interview question');
      error.statusCode = 502;
      throw error;
    }

    res.status(200).json({
      success: true,
      data: {
        question: result.question.trim(),
        jobRole: body.jobRole,
        difficulty: body.difficulty,
        questionNumber: body.questionNumber,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function evaluateInterviewAnswer(req, res, next) {
  try {
    const body = req.body;
    validateEvaluationRequest(body);

    const prompt = buildEvaluationPromptV3({
      jobRole: body.jobRole,
      difficulty: body.difficulty,
      question: body.question.trim(),
      answer: body.studentAnswer.trim(),
    });
    const result = await generateJsonResponse(prompt, evaluationResponseSchema);

    validateEvaluationResult(result);

    const parameterScores = result.parameterScores;

    res.status(200).json({
      score: calculateEvaluationScore(parameterScores),
      technicalCorrectness: parameterScores.technicalCorrectness,
      conceptualUnderstanding: parameterScores.conceptualUnderstanding,
      clarity: parameterScores.clarityOfExplanation,
      completeness: parameterScores.completeness,
      strengths: result.strengths,
      improvements: result.areasOfImprovement,
      improvedAnswer: result.improvedSampleAnswer.trim(),
    });
  } catch (error) {
    next(error);
  }
}

export {
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  validateEvaluationRequest,
  validateEvaluationResult,
  calculateEvaluationScore,
};