// Version 1 keeps the instruction short and focused on one interview question.
function buildQuestionPromptV1({ jobRole }) {
  return `Generate one interview question for the ${jobRole} job role. Return the question as JSON.`;
}

// Version 2 adds interviewer context, role expectations, and difficulty.
function buildQuestionPromptV2({ jobRole, difficulty }) {
  return `You are an experienced technical interviewer. Generate exactly one interview question for the ${jobRole} job role at ${difficulty} difficulty. Use a realistic hiring interview context and do not provide an answer. Return the question as JSON.`;
}

// Version 3 uses performance and question history to adapt while avoiding repeats.
function buildQuestionPromptV3({
  jobRole,
  difficulty,
  questionNumber,
  previousPerformance,
  previousQuestions,
}) {
  return `You are a professional technical interviewer conducting a structured job interview.
Job role: ${jobRole}
Requested difficulty: ${difficulty}
Question number: ${questionNumber}
Previous performance: ${JSON.stringify(previousPerformance || {})}
Previously asked questions: ${JSON.stringify(previousQuestions || [])}

Generate exactly one new interview question appropriate for this job role. Adjust its difficulty to the candidate's previous performance while respecting the requested difficulty as a starting point. Do not repeat or closely rephrase any previously asked question. Do not include an answer, introduction, or explanation. Return only valid JSON matching the provided schema.`;
}

// Version 1 gives a simple evaluation using the required four criteria.
function buildEvaluationPromptV1({ jobRole, question, answer }) {
  return `Evaluate this ${jobRole} interview answer to the question "${question}": "${answer}". Score technical correctness, conceptual understanding, clarity of explanation, and completeness. Give a score out of 10, strengths, areas of improvement, and an improved sample answer. Return JSON.`;
}

// Version 2 adds the perspective of an experienced interviewer and clear criteria.
function buildEvaluationPromptV2({ jobRole, difficulty, question, answer }) {
  return `You are an experienced technical interviewer evaluating a ${difficulty}-level ${jobRole} interview answer.
Question: ${question}
Candidate answer: ${answer}

Evaluate technical correctness, conceptual understanding, clarity of explanation, and completeness. Give each criterion a score from 0 to 10, then give one overall score out of 10. Identify specific strengths and areas of improvement, and provide an improved sample answer appropriate for the role and difficulty. Return the evaluation as JSON.`;
}

// Version 3 sets strict scoring and output requirements for production use.
function buildEvaluationPromptV3({ jobRole, difficulty, question, answer }) {
  return `You are a professional technical interviewer. Evaluate the candidate fairly and only using evidence in their answer.
Job role: ${jobRole}
Difficulty: ${difficulty}
Question: ${question}
Candidate answer: ${answer}

Score these four parameters separately from 0 to 10: technical correctness, conceptual understanding, clarity of explanation, and completeness. Do not give a high score to an answer that is factually incorrect, irrelevant, or missing the core concept. If the central technical idea is wrong, score technical correctness from 0 to 3 even if the answer is clearly explained. Do not let presentation compensate for incorrect technical content. Judge the answer in the context of the selected job role and difficulty. Give simple, concise feedback that a student can act on. Write an improved sample answer that directly answers the question without inventing candidate experience.

Give specific strengths and areas of improvement. Use these exact JSON keys: score, parameterScores (with technicalCorrectness, conceptualUnderstanding, clarityOfExplanation, completeness), strengths, areasOfImprovement, and improvedSampleAnswer. Calculate score out of 10 as the arithmetic mean of the four parameter scores, rounded to one decimal place.

Return only valid JSON matching the provided schema. Use no markdown, code fences, or text outside the JSON. Do not omit any required field.`;
}

export {
  buildQuestionPromptV1,
  buildQuestionPromptV2,
  buildQuestionPromptV3,
  buildEvaluationPromptV1,
  buildEvaluationPromptV2,
  buildEvaluationPromptV3,
};