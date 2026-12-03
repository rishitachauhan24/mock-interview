import test from 'node:test';
import assert from 'node:assert/strict';
import * as prompts from '../prompts/interviewPrompts.js';

const sample = {
  jobRole: 'Backend Developer',
  difficulty: 'hard',
  questionNumber: 4,
  previousPerformance: { score: 6 },
  previousQuestions: ['What is REST?'],
  question: 'How does an index improve a database query?',
  answer: 'It helps the database find records faster.',
};

test('question prompt versions include progressively richer context', () => {
  const basic = prompts.buildQuestionPromptV1(sample);
  const detailed = prompts.buildQuestionPromptV2(sample);
  const optimized = prompts.buildQuestionPromptV3(sample);

  assert.match(basic, /Backend Developer/);
  assert.match(detailed, /experienced technical interviewer/i);
  assert.match(detailed, /hard difficulty/);
  assert.match(detailed, /exactly one interview question/);
  assert.match(optimized, /Question number: 4/);
  assert.match(optimized, /Previous performance:.*score.*6/);
  assert.match(optimized, /Previously asked questions:.*What is REST/);
  assert.match(optimized, /Do not repeat/i);
  assert.match(optimized, /Return only valid JSON/);
  assert.notEqual(basic, detailed);
  assert.notEqual(detailed, optimized);
});

test('all evaluation prompt versions request the required feedback', () => {
  const builders = [
    prompts.buildEvaluationPromptV1,
    prompts.buildEvaluationPromptV2,
    prompts.buildEvaluationPromptV3,
  ];
  const requiredTerms = [
    /technical correctness/i,
    /conceptual understanding/i,
    /clarity of explanation/i,
    /completeness/i,
    /score out of 10/i,
    /strengths/i,
    /areas of improvement/i,
    /improved sample answer/i,
  ];

  for (const buildPrompt of builders) {
    const prompt = buildPrompt(sample);
    for (const term of requiredTerms) {
      assert.match(prompt, term);
    }
    assert.match(prompt, /Backend Developer/);
    assert.match(prompt, /How does an index/);
    assert.match(prompt, /It helps the database/);
  }
});

test('detailed and optimized evaluation prompts include difficulty and structured output rules', () => {
  const detailed = prompts.buildEvaluationPromptV2(sample);
  const optimized = prompts.buildEvaluationPromptV3(sample);

  assert.match(detailed, /hard-level/);
  assert.match(detailed, /each criterion a score from 0 to 10/i);
  assert.match(optimized, /Difficulty: hard/);
  assert.match(optimized, /arithmetic mean/i);
  assert.match(optimized, /Return only valid JSON/);
  assert.match(optimized, /no markdown/i);
});