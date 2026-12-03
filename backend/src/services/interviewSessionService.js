import mongoose from 'mongoose';
import InterviewSession from '../models/Interview.js';
import {
  buildQuestionPromptV3,
  buildEvaluationPromptV3,
} from '../../prompts/interviewPrompts.js';
import { generateJsonResponse } from './geminiService.js';

const supportedJobRoles = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Python Developer',
  'Java Developer',
];
const supportedDifficulties = ['Easy', 'Medium', 'Hard'];
const supportedQuestionCounts = [5, 10, 15];

const questionSchema = {
  type: 'object',
  properties: { question: { type: 'string' } },
  required: ['question'],
};

const evaluationSchema = {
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

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateJobRoleAndDifficulty(jobRole, difficulty) {
  if (!supportedJobRoles.includes(jobRole)) {
    throw createError(`jobRole must be one of: ${supportedJobRoles.join(', ')}`, 400);
  }

  if (!supportedDifficulties.includes(difficulty)) {
    throw createError(`difficulty must be one of: ${supportedDifficulties.join(', ')}`, 400);
  }
}

function validateQuestionCount(totalQuestions) {
  if (!supportedQuestionCounts.includes(totalQuestions)) {
    throw createError('totalQuestions must be 5, 10, or 15', 400);
  }
}

function validateSessionId(sessionId) {
  if (typeof sessionId !== 'string' || !mongoose.isValidObjectId(sessionId)) {
    throw createError('sessionId must be a valid session ID', 400);
  }
}

function validateScore(score) {
  return typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 10;
}

function calculateAverage(values) {
  if (values.length === 0) {
    return 0;
  }

  return Number((values.reduce((total, value) => total + value, 0) / values.length).toFixed(1));
}

function calculateEvaluationScore(parameterScores) {
  return calculateAverage([
    parameterScores.technicalCorrectness,
    parameterScores.conceptualUnderstanding,
    parameterScores.clarityOfExplanation,
    parameterScores.completeness,
  ]);
}

function validateEvaluationResult(result) {
  const parameterScores = result?.parameterScores;
  const scoreNames = [
    'technicalCorrectness',
    'conceptualUnderstanding',
    'clarityOfExplanation',
    'completeness',
  ];

  if (!validateScore(result?.score) || !parameterScores || typeof parameterScores !== 'object') {
    throw createError('Gemini returned invalid evaluation scores', 502);
  }

  if (scoreNames.some((name) => !validateScore(parameterScores[name]))) {
    throw createError('Gemini returned a score outside the 0 to 10 range', 502);
  }

  if (
    !Array.isArray(result.strengths)
    || !result.strengths.every((item) => typeof item === 'string')
    || !Array.isArray(result.areasOfImprovement)
    || !result.areasOfImprovement.every((item) => typeof item === 'string')
    || typeof result.improvedSampleAnswer !== 'string'
    || !result.improvedSampleAnswer.trim()
  ) {
    throw createError('Gemini returned an incomplete evaluation response', 502);
  }
}

function getCompletedQuestions(session) {
  return session.questions.filter((item) => item.answer?.trim() && item.evaluation);
}

function getPerformanceSummary(session) {
  const completedQuestions = getCompletedQuestions(session);
  const evaluations = completedQuestions.map((item) => item.evaluation);

  if (evaluations.length === 0) {
    return { questionsEvaluated: 0, averageScore: null, recentScores: [] };
  }

  return {
    questionsEvaluated: evaluations.length,
    averageScore: calculateAverage(evaluations.map((item) => item.score)),
    recentScores: evaluations.slice(-3).map((item) => item.score),
  };
}

function getAdaptiveDifficulty(selectedDifficulty, performance) {
  const selectedIndex = supportedDifficulties.indexOf(selectedDifficulty);
  const averageScore = performance.averageScore;

  if (averageScore === null) {
    return selectedDifficulty;
  }
  if (averageScore >= 8) {
    return supportedDifficulties[Math.min(selectedIndex + 1, supportedDifficulties.length - 1)];
  }
  if (averageScore < 5) {
    return supportedDifficulties[Math.max(selectedIndex - 1, 0)];
  }

  return selectedDifficulty;
}

function normalizeQuestion(question) {
  return question.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function isRepeatedQuestion(question, previousQuestions) {
  const normalizedQuestion = normalizeQuestion(question);
  return previousQuestions.some((previous) => normalizeQuestion(previous) === normalizedQuestion);
}

async function generateUniqueQuestion(session, questionNumber, difficulty = session.difficulty) {
  const previousQuestions = session.questions.map((item) => item.question);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const prompt = buildQuestionPromptV3({
      jobRole: session.jobRole,
      difficulty,
      questionNumber,
      previousPerformance: getPerformanceSummary(session),
      previousQuestions,
    });
    const result = await generateJsonResponse(prompt, questionSchema);

    if (typeof result.question !== 'string' || !result.question.trim()) {
      throw createError('Gemini returned an invalid interview question', 502);
    }

    const question = result.question.trim();
    if (!isRepeatedQuestion(question, previousQuestions)) {
      return question;
    }

    previousQuestions.push(question);
  }

  throw createError('Gemini repeated an earlier question; no question was saved', 502);
}

async function startInterview({ jobRole, difficulty, totalQuestions }) {
  validateJobRoleAndDifficulty(jobRole, difficulty);
  validateQuestionCount(totalQuestions);

  const sessionDraft = { jobRole, difficulty, questions: [] };
  const question = await generateUniqueQuestion(sessionDraft, 1);
  const session = await InterviewSession.create({
    jobRole,
    difficulty,
    totalQuestions,
    questions: [{ questionNumber: 1, difficulty, question }],
  });

  return {
    sessionId: session.id,
    jobRole: session.jobRole,
    difficulty: session.difficulty,
    totalQuestions: session.totalQuestions,
    questionNumber: 1,
    question,
  };
}

async function findSession(sessionId) {
  validateSessionId(sessionId);
  const session = await InterviewSession.findById(sessionId);

  if (!session) {
    throw createError('Interview session was not found', 404);
  }

  return session;
}

function requireActiveSession(session) {
  if (session.status !== 'active') {
    throw createError('This interview session is already completed', 409);
  }
}

async function generateNextQuestion(sessionId) {
  const session = await findSession(sessionId);
  requireActiveSession(session);

  const lastQuestion = session.questions.at(-1);
  if (!lastQuestion || !lastQuestion.answer?.trim() || !lastQuestion.evaluation) {
    throw createError('Evaluate the current question before requesting the next one', 409);
  }
  if (session.questions.length >= session.totalQuestions) {
    throw createError('All questions are complete; request the final report', 409);
  }

  const questionNumber = session.questions.length + 1;
  const performance = getPerformanceSummary(session);
  const questionDifficulty = getAdaptiveDifficulty(session.difficulty, performance);
  const question = await generateUniqueQuestion(session, questionNumber, questionDifficulty);

  session.questions.push({
    questionNumber,
    difficulty: questionDifficulty,
    question,
  });

  try {
    await session.save();
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError) {
      throw createError('The session changed during this request; reload and try again', 409);
    }
    throw error;
  }

  return {
    sessionId: session.id,
    jobRole: session.jobRole,
    difficulty: questionDifficulty,
    questionNumber,
    question,
  };
}

async function getInterviewSession(sessionId) {
  const session = await findSession(sessionId);
  const completedQuestions = getCompletedQuestions(session);

  return {
    id: session.id,
    jobRole: session.jobRole,
    difficulty: session.difficulty,
    totalQuestions: session.totalQuestions,
    status: session.status,
    questions: session.questions.map((item) => ({
      id: item.id,
      questionNumber: item.questionNumber,
      difficulty: item.difficulty,
      question: item.question,
      answer: item.answer,
      answeredAt: item.answeredAt,
      evaluation: item.evaluation,
    })),
    progress: { attempted: completedQuestions.length, total: session.totalQuestions },
    finalReport: session.finalReport,
    createdAt: session.createdAt,
    completedAt: session.completedAt,
  };
}

async function evaluateSessionAnswer({ sessionId, studentAnswer }) {
  validateSessionId(sessionId);
  if (typeof studentAnswer !== 'string' || !studentAnswer.trim()) {
    throw createError('studentAnswer is required and must not be empty', 400);
  }

  const session = await findSession(sessionId);
  requireActiveSession(session);

  const currentQuestion = session.questions.at(-1);
  if (!currentQuestion) {
    throw createError('No interview question is available to evaluate', 409);
  }
  if (currentQuestion.evaluation || currentQuestion.answer?.trim()) {
    throw createError('This question has already been answered', 409);
  }

  const prompt = buildEvaluationPromptV3({
    jobRole: session.jobRole,
    difficulty: currentQuestion.difficulty,
    question: currentQuestion.question,
    answer: studentAnswer.trim(),
  });
  const result = await generateJsonResponse(prompt, evaluationSchema);
  validateEvaluationResult(result);

  const parameterScores = result.parameterScores;
  const evaluation = {
    score: calculateEvaluationScore(parameterScores),
    technicalCorrectness: parameterScores.technicalCorrectness,
    conceptualUnderstanding: parameterScores.conceptualUnderstanding,
    clarity: parameterScores.clarityOfExplanation,
    completeness: parameterScores.completeness,
    strengths: result.strengths,
    improvements: result.areasOfImprovement,
    improvedAnswer: result.improvedSampleAnswer.trim(),
  };

  currentQuestion.answer = studentAnswer.trim();
  currentQuestion.answeredAt = new Date();
  currentQuestion.evaluation = evaluation;

  try {
    await session.save();
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError) {
      throw createError('The session changed during this request; reload and try again', 409);
    }
    throw error;
  }

  return {
    sessionId: session.id,
    questionNumber: currentQuestion.questionNumber,
    ...evaluation,
  };
}

function getUniqueFeedback(questions, field) {
  const feedback = questions.flatMap((item) => item.evaluation[field]);
  const seen = new Set();

  return feedback.filter((item) => {
    const normalized = item.trim().toLocaleLowerCase();
    if (!normalized || seen.has(normalized)) {
      return false;
    }
    seen.add(normalized);
    return true;
  });
}

function buildFinalReport(session) {
  if (session.questions.length === 0) {
    throw createError('No interview questions are available for a report', 409);
  }

  const incompleteQuestion = session.questions.some((item) => (
    !item.answer?.trim() || !item.evaluation
  ));
  if (incompleteQuestion || session.questions.length !== session.totalQuestions) {
    throw createError('Complete and evaluate every generated answer before requesting the final report', 409);
  }

  const questions = getCompletedQuestions(session);
  const averageScore = calculateAverage(questions.map((item) => item.evaluation.score));
  const strengths = getUniqueFeedback(questions, 'strengths');
  const weakAreas = getUniqueFeedback(questions, 'improvements');
  const preparationRecommendations = weakAreas.length > 0
    ? weakAreas.map((area) => (
      `Focus on "${area}" by applying it to a ${session.jobRole} example, then explain your reasoning aloud.`
    ))
    : [
      `Keep practicing ${session.difficulty.toLowerCase()}-level ${session.jobRole} questions under timed conditions, and review one new topic after each session.`,
    ];

  let performanceLevel = 'needs more practice';
  if (averageScore >= 8) {
    performanceLevel = 'strong';
  } else if (averageScore >= 6) {
    performanceLevel = 'developing';
  }

  const overallPerformanceSummary = `You completed ${questions.length} question(s) for ${session.jobRole} at ${session.difficulty} difficulty. Your average score was ${averageScore}/10, indicating ${performanceLevel} performance based on the saved evaluations.`;

  return {
    jobRole: session.jobRole,
    difficulty: session.difficulty,
    totalQuestionsAttempted: questions.length,
    averageScore,
    overallPerformanceSummary,
    strengths,
    weakAreas,
    preparationRecommendations,
  };
}

async function finalizeInterview(sessionId) {
  const session = await findSession(sessionId);

  if (session.status === 'completed' && session.finalReport) {
    return session.finalReport.toObject();
  }

  const report = buildFinalReport(session);
  session.finalReport = report;
  session.status = 'completed';
  session.completedAt = new Date();

  try {
    await session.save();
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError) {
      throw createError('The session changed during this request; reload and try again', 409);
    }
    throw error;
  }

  return report;
}

export {
  startInterview,
  generateNextQuestion,
  evaluateSessionAnswer,
  getInterviewSession,
  finalizeInterview,
  buildFinalReport,
  calculateEvaluationScore,
  isRepeatedQuestion,
  getAdaptiveDifficulty,
  validateQuestionCount,
  validateEvaluationResult,
};