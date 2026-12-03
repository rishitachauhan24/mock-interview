import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEvaluationScore,
  validateEvaluationRequest,
  validateEvaluationResult,
} from '../src/controllers/interviewController.js';

const validRequest = {
  jobRole: 'Backend Developer',
  difficulty: 'Medium',
  question: 'What is an API?',
  studentAnswer: 'An API allows software systems to communicate.',
};

const validResult = {
  score: 8,
  parameterScores: {
    technicalCorrectness: 8,
    conceptualUnderstanding: 8,
    clarityOfExplanation: 9,
    completeness: 7,
  },
  strengths: ['Clear explanation'],
  areasOfImprovement: ['Add an example'],
  improvedSampleAnswer: 'An API defines how software systems communicate.',
};

test('answer evaluation accepts supported roles and difficulties with non-empty answers', () => {
  assert.doesNotThrow(() => validateEvaluationRequest(validRequest));
});

test('answer evaluation rejects empty answer, unsupported role, and invalid difficulty', () => {
  assert.throws(
    () => validateEvaluationRequest({ ...validRequest, studentAnswer: '  ' }),
    /studentAnswer is required/,
  );
  assert.throws(
    () => validateEvaluationRequest({ ...validRequest, jobRole: 'Designer' }),
    /jobRole must be one of/,
  );
  assert.throws(
    () => validateEvaluationRequest({ ...validRequest, difficulty: 'Expert' }),
    /difficulty must be one of/,
  );
});

test('final evaluation score is the mean of the four criteria', () => {
  assert.equal(calculateEvaluationScore(validResult.parameterScores), 8);
  assert.equal(calculateEvaluationScore({
    technicalCorrectness: 10,
    conceptualUnderstanding: 9,
    clarityOfExplanation: 8,
    completeness: 7,
  }), 8.5);
});

test('AI evaluation scores and feedback fields are validated', () => {
  assert.doesNotThrow(() => validateEvaluationResult(validResult));
  assert.throws(
    () => validateEvaluationResult({
      ...validResult,
      parameterScores: { ...validResult.parameterScores, technicalCorrectness: 10.1 },
    }),
    /outside the 0 to 10 range/,
  );
  assert.throws(
    () => validateEvaluationResult({ ...validResult, strengths: 'Clear explanation' }),
    /incomplete evaluation response/,
  );
  assert.throws(
    () => validateEvaluationResult({ ...validResult, improvedSampleAnswer: ' ' }),
    /incomplete evaluation response/,
  );
});