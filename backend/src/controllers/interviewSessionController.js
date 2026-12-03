import {
  startInterview,
  generateNextQuestion,
  evaluateSessionAnswer,
  getInterviewSession as loadInterviewSession,
  finalizeInterview,
} from '../services/interviewSessionService.js';

function getRequestBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    const error = new Error('Request body must be a JSON object');
    error.statusCode = 400;
    throw error;
  }

  return req.body;
}

async function startInterviewSession(req, res, next) {
  try {
    const body = getRequestBody(req);
    const session = await startInterview({
      jobRole: body.jobRole,
      difficulty: body.difficulty,
      totalQuestions: body.totalQuestions,
    });

    res.status(201).json({ success: true, ...session });
  } catch (error) {
    next(error);
  }
}

async function generateNextInterviewQuestion(req, res, next) {
  try {
    const body = getRequestBody(req);
    const question = await generateNextQuestion(body.sessionId);

    res.status(200).json({ success: true, ...question });
  } catch (error) {
    next(error);
  }
}

async function evaluateSessionInterviewAnswer(req, res, next) {
  try {
    const body = getRequestBody(req);
    const evaluation = await evaluateSessionAnswer({
      sessionId: body.sessionId,
      studentAnswer: body.studentAnswer,
    });

    res.status(200).json({ success: true, ...evaluation });
  } catch (error) {
    next(error);
  }
}

async function getFinalInterviewReport(req, res, next) {
  try {
    const body = getRequestBody(req);
    const report = await finalizeInterview(body.sessionId);

    res.status(200).json({ success: true, ...report });
  } catch (error) {
    next(error);
  }
}

async function getInterviewSession(req, res, next) {
  try {
    const session = await loadInterviewSession(req.params.id);
    res.status(200).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
}

export {
  startInterviewSession,
  generateNextInterviewQuestion,
  evaluateSessionInterviewAnswer,
  getFinalInterviewReport,
  getInterviewSession,
};