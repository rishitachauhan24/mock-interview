import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFinalReport,
  isRepeatedQuestion,
  getAdaptiveDifficulty,
  validateQuestionCount,
} from '../src/services/interviewSessionService.js';

const completeSession = {
  jobRole: 'Backend Developer',
  difficulty: 'Medium',
  totalQuestions: 2,
  questions: [
    {
      answer: 'An API allows services to communicate.',
      evaluation: {
        score: 8,
        strengths: ['Clear definition'],
        improvements: ['Add a practical example'],
      },
    },
    {
      answer: 'An index helps locate matching records.',
      evaluation: {
        score: 6,
        strengths: ['Correct core idea'],
        improvements: ['Explain the read/write tradeoff'],
      },
    },
  ],
};

test('final report uses only completed evaluation data', () => {
  const report = buildFinalReport(completeSession);

  assert.equal(report.jobRole, 'Backend Developer');
  assert.equal(report.difficulty, 'Medium');
  assert.equal(report.totalQuestionsAttempted, 2);
  assert.equal(report.averageScore, 7);
  assert.deepEqual(report.strengths, ['Clear definition', 'Correct core idea']);
  assert.deepEqual(report.weakAreas, [
    'Add a practical example',
    'Explain the read/write tradeoff',
  ]);
  assert.equal(report.preparationRecommendations.length, 2);
});

test('final report still provides a role- and difficulty-aware recommendation without improvement feedback', () => {
  const session = {
    ...completeSession,
    questions: completeSession.questions.map((question) => ({
      ...question,
      evaluation: { ...question.evaluation, improvements: [] },
    })),
  };
  const report = buildFinalReport(session);

  assert.deepEqual(report.weakAreas, []);
  assert.equal(report.preparationRecommendations.length, 1);
  assert.match(report.preparationRecommendations[0], /Backend Developer/);
  assert.match(report.preparationRecommendations[0], /medium-level/);
});

test('final report refuses a session with an unanswered or unevaluated question', () => {
  assert.throws(
    () => buildFinalReport({
      ...completeSession,
      questions: [...completeSession.questions, { answer: null, evaluation: null }],
    }),
    /Complete and evaluate every generated answer/,
  );
});

test('repeated questions are detected after case and punctuation normalization', () => {
  assert.equal(isRepeatedQuestion('What is REST?', [' what is rest ']), true);
  assert.equal(isRepeatedQuestion('Explain GraphQL', ['What is REST?']), false);
});

test('session length is limited to 5, 10, or 15 questions', () => {
  for (const count of [5, 10, 15]) {
    assert.doesNotThrow(() => validateQuestionCount(count));
  }
  assert.throws(() => validateQuestionCount(6), /totalQuestions must be 5, 10, or 15/);
});

test('next-question difficulty adapts one step using saved average performance', () => {
  assert.equal(getAdaptiveDifficulty('Medium', { averageScore: 8.5 }), 'Hard');
  assert.equal(getAdaptiveDifficulty('Medium', { averageScore: 4.5 }), 'Easy');
  assert.equal(getAdaptiveDifficulty('Easy', { averageScore: 9 }), 'Medium');
  assert.equal(getAdaptiveDifficulty('Hard', { averageScore: 3 }), 'Medium');
  assert.equal(getAdaptiveDifficulty('Medium', { averageScore: 6 }), 'Medium');
});