# AI-Powered Mock Interview Assistant

## 1. Project Title

**AI-Powered Mock Interview Assistant**  
BCA 303 - Introduction to Prompt Engineering

## 2. Introduction

This project is a full-stack web application for technical interview practice. A student selects a job role, difficulty, and session length, then answers one generated question at a time. The backend sends prompts to Google's Gemini API, validates its structured responses, and stores the interview session, answers, scores, and feedback in MongoDB. At the end, a report is calculated from the saved evaluations.

## 3. Problem Statement

Students can find it difficult to practise technical interviews consistently and receive specific feedback. Generic question lists do not adapt to a selected job role or a student's demonstrated performance. This project provides a repeatable practice workflow and records the answers and evaluations that support its final report.

## 4. Objectives

- Provide practice for five supported developer roles and three difficulty levels.
- Generate one question at a time and avoid repeating previous questions in a session.
- Evaluate answers on technical correctness, conceptual understanding, clarity, and completeness.
- Calculate scores in the backend and validate AI responses before showing them.
- Persist sessions and generate reports only after every selected question has an evaluated answer.
- Demonstrate prompt refinement through three separately testable prompt versions.
- Keep the Gemini API key on the backend and use Fetch in the frontend.

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript ES modules, React Router DOM, Fetch API, normal CSS |
| Backend | Node.js 22+, Express.js, JavaScript ES modules, REST APIs |
| Database | MongoDB, Mongoose |
| AI | Google Gemini API, official `@google/genai` SDK |
| Tests | Node.js built-in `node:test` and `node:assert` |

Axios, Python, TypeScript, and Tailwind CSS are not used by the application.

## 6. System Architecture

```mermaid
flowchart LR
    Student[Student in React app] -->|Fetch JSON requests| Express[Express REST API]
    Express --> Controller[Interview controllers]
    Controller --> SessionService[Interview session service]
    SessionService --> Prompt[Prompt V3 builders]
    SessionService --> Gemini[Google Gemini via @google/genai]
    SessionService --> Model[Mongoose Interview model]
    Model --> Mongo[(MongoDB)]
    Gemini -->|Structured JSON| SessionService
    SessionService -->|Validated response and saved state| Controller
    Controller --> Student
```

The frontend never receives or stores the Gemini key. The server reads it from `backend/.env`. Session summaries use saved evaluations; they are not fabricated by asking the model for unobserved performance data.

## 7. Folder Structure

```text
Mock Interview/
|-- docs/
|   `-- ACADEMIC_REPORT.md
|-- frontend/
|   |-- src/
|   |   |-- pages/        Home, setup, interview, and report screens
|   |   |-- services/     Fetch API client
|   |   `-- styles/       Responsive cream/green CSS
|   |-- .env              Frontend API base URL only
|   |-- package.json
|   `-- vite.config.js
|-- backend/
|   |-- prompts/          Three question and evaluation prompt versions
|   |-- src/
|   |   |-- config/       MongoDB connection
|   |   |-- controllers/  Request and response handling
|   |   |-- middleware/   Error responses
|   |   |-- models/       Mongoose Interview schema
|   |   |-- routes/       Health, prompt, Gemini, and interview routes
|   |   |-- services/     Gemini and session workflow logic
|   |   `-- server.js     Express application bootstrap
|   |-- tests/            Prompt, evaluation, and session tests
|   |-- .env              Private backend settings (not committed)
|   |-- .env.example
|   |-- .gitignore
|   `-- package.json
|-- .gitignore
`-- README.md
```

## 8. AI Tools Used

- **Google Gemini API**: generates interview questions and evaluates submitted answers.
- **Official `@google/genai` JavaScript SDK**: server-side API client for structured JSON output.
- **Prompt engineering**: three levels of question-generation and answer-evaluation prompts; V3 is the default production prompt.

A successful live Gemini response depends on a valid Google AI Studio API key, model availability, quota, and network access. The current environment's live Gemini attempt returned an SDK `ApiError`; that outcome is documented in the test report rather than represented as a successful AI test.

## 9. Development Prompt Set

These are ten example development prompts and their intended purpose in building or reviewing the project. They are process examples, not claims that an AI-generated answer was accepted without code review.

| # | Development prompt | Purpose |
|---|---|---|
| 1 | Inspect the existing React app and preserve its established colors, typography, and working files. | Audit before frontend changes. |
| 2 | Build a responsive React Router flow for home, setup, interview, and final report. | Define the user-facing page structure. |
| 3 | Connect frontend actions to REST endpoints with Fetch and show network/API errors clearly. | Keep browser integration on native Fetch. |
| 4 | Validate job role, difficulty, question count, session ID, and non-empty answer on the server. | Define API input validation. |
| 5 | Generate one role-specific interview question and return JSON matching a schema. | Shape question-generation output. |
| 6 | Evaluate an answer on four named criteria, each scored from zero to ten. | Define the evaluation rubric. |
| 7 | Calculate the final score on the server as the mean of the four criterion scores. | Avoid trusting an AI-supplied aggregate. |
| 8 | Use previous saved scores and question history to adjust the next question without repeating it. | Refine adaptive question generation. |
| 9 | Build a report only from completed answers and stored evaluation data; reject incomplete sessions. | Prevent unsupported report claims. |
| 10 | Review test results and label external-service checks as blocked when credentials or API access fail. | Keep test reporting evidence-based. |

## 10. Three Prompt Versions

Question generation and answer evaluation each have separate V1, V2, and V3 functions in `backend/prompts/interviewPrompts.js`.

### Version 1 - Basic

- Short, simple instruction.
- Uses the selected job role for question generation.
- Requests scores, strengths, improvements, and an improved sample answer for evaluation.
- Intended as the baseline prompt.

### Version 2 - Role-Based Detailed

- Assigns Gemini the role of an experienced technical interviewer.
- Includes job role and difficulty.
- Requests one question or detailed criterion-level evaluation.
- Provides more context and stronger output guidance than V1.

### Version 3 - Optimized Production Prompt

- Uses the professional technical interviewer role.
- Includes role, difficulty, question number, previous performance, and previous question history for question generation.
- Instructs the model not to repeat questions and to adjust complexity based on saved performance.
- Evaluation prompt penalizes incorrect core concepts and requests simple, role-aware feedback.
- Requests schema-constrained JSON without extra prose.
- Backend validates scores and calculates the final average itself.

The prompt test endpoints accept `version` (`v1`, `v2`, or `v3`); when omitted they default to V3. The session workflow uses V3.

## 11. Prompt Comparison and Refinement

| Version | Context | Constraints | Trade-off |
|---|---|---|---|
| V1 Basic | Job role and task | Basic JSON request | Short and easy to understand; less control over context and output. |
| V2 Detailed | Interviewer role, role, difficulty | One question; individual evaluation criteria | More relevant guidance, but does not adapt to a session history. |
| V3 Optimized | Role, selected difficulty, question number, saved scores/history | Avoid repeats, score accurately, schema-based JSON only | Most contextual and consistent; relies on backend validation and actual saved history. |

Refinement adds one useful constraint at a time: first role relevance, then interviewer/difficulty context, then history-aware adaptation and strict structured output. Server-side validation remains necessary because prompt instructions alone cannot guarantee valid or truthful output.

## 12. API Documentation

All URLs below assume the backend is at `http://localhost:5000`. JSON requests use `Content-Type: application/json`.

### Health

`GET /api/health`

Returns server status and MongoDB connection state.

### Start Session

`POST /api/interview/start`

```json
{
  "jobRole": "Backend Developer",
  "difficulty": "Medium",
  "totalQuestions": 5
}
```

Allowed roles: Frontend Developer, Backend Developer, Full Stack Developer, Python Developer, Java Developer. Difficulty: Easy, Medium, Hard. Question count: 5, 10, 15. On success, response includes `sessionId` and the first question.

### Get Saved Session

`GET /api/interview/:id`

Example: `GET /api/interview/SESSION_ID`. Returns selected role/difficulty, target count, generated questions, stored answers/evaluations, progress, status, and saved final report when available.

### Evaluate Current Answer

`POST /api/interview/evaluate-answer`

```json
{
  "sessionId": "SESSION_ID_FROM_START_RESPONSE",
  "studentAnswer": "An API lets software systems communicate through agreed requests and responses."
}
```

The backend loads the actual pending question and session role from MongoDB. Empty answers and duplicate submissions are rejected. The result contains the average score, four criterion scores, strengths, improvements, and improved answer; these values are persisted to the session.

### Generate Next Question

`POST /api/interview/next-question`

```json
{
  "sessionId": "SESSION_ID_FROM_START_RESPONSE"
}
```

The current question must first have an evaluated answer. Previous question text and stored performance are included in prompt V3. Difficulty can move one step up for an average of at least 8, one step down below 5, and otherwise remains at the selected level. The selected session difficulty remains unchanged in the session record; each generated question stores its actual difficulty.

### Final Report

`POST /api/interview/final-report`

```json
{
  "sessionId": "SESSION_ID_FROM_START_RESPONSE"
}
```

Requires exactly the selected number of questions, all answered and evaluated. The saved report includes role, selected difficulty, attempted count, average of saved scores, a rule-based summary, deduplicated strengths/weak areas, and preparation recommendations derived from stored improvement feedback. Incomplete sessions return HTTP 409.

### Prompt Version Test Endpoints

`POST /api/prompts/question` and `POST /api/prompts/evaluate` accept `version` to compare V1/V2/V3 independently. These are prompt-testing endpoints, separate from the persisted session flow.

### Postman Workflow

1. Start the backend and MongoDB.
2. Send the session-start JSON above and copy `sessionId` from the real response.
3. Submit the real answer with the evaluate endpoint.
4. Repeat next-question then answer-evaluation until the chosen question count is reached.
5. Send the session ID to final-report.
6. Use GET session to inspect saved state or resume after reloading the frontend.

Do not invent a session ID or use sample scores as evidence. Replace the ID placeholder with the ID returned by a successful start request.

## 13. Testing Report

Tests run with `cd backend; npm test`. Results recorded during this implementation: **12 passed, 0 failed** for the automated Node test suite. Tests are local assertions and do not call Gemini or require test database records.

| # | Test case | Evidence/status |
|---|---|---|
| 1 | Valid interview start and first generated question | BLOCKED - requires a successful Gemini generation. The current Gemini connectivity check returns HTTP 502, so no session ID or question is fabricated. |
| 2 | Invalid job role | PASS - actual `POST /api/interview/start` validation returned HTTP 400 before Gemini. |
| 3 | Empty answer submission | PASS - unit test and actual HTTP request returned HTTP 400 before Gemini/database mutation. |
| 4 | Valid answer evaluation | BLOCKED for a live AI result - evaluation schema and score handling pass unit tests, but a real score depends on the currently unavailable Gemini call. |
| 5 | Final report generation | PASS at unit level - completed evaluation fixture produces a 7.0 mean and derived feedback; a real MongoDB report requires a completed Gemini-backed session and was not claimed. |
| 6 | Invalid session ID | PASS - actual `GET /api/interview/not-an-id` returned HTTP 400. |
| 7 | Gemini API failure handling | PASS - actual `POST /api/gemini/test` returned safe HTTP 502; provider key/details were not returned. |
| 8 | Invalid question count and allowed counts | PASS - actual HTTP request rejected 6 with HTTP 400; unit tests accept 5, 10, and 15. |
| 9 | Next-question adaptation and duplicate detection | PASS - unit tests cover score thresholds and normalized repeated-question detection. |
| 10 | Incomplete final report | PASS - unit test rejects unanswered or unevaluated questions. |
| 11 | MongoDB and browser-to-backend health | PASS - backend startup connected to MongoDB; browser-origin health request returned HTTP 200 with `database: connected`. |
| 12 | Frontend production build and mobile overflow | PASS - Vite build succeeded; 375px mobile document width matched viewport width. |
| 13 | Automated backend test suite | PASS - `npm test`: 12 passed, 0 failed. |

A passing report calculation test is a unit test with an explicitly constructed fixture; it is not evidence that a real interview session or final report was written to the configured MongoDB instance.

## 14. Debugging Examples

### Example 1: Frontend returned 404/blank output

**Observed:** Vite was launched from the project root with a positional host-like argument, so Vite treated it as a different project path and served 404.  
**Fix:** Start the command from `frontend/` using `npm run dev`. The Vite document then returned HTTP 200 and rendered the React app.

### Example 2: Gemini returned an API error

**Observed:** A valid question-generation request reached Gemini, but the SDK raised `ApiError`; the API returned a generic 502.  
**Handling:** Provider details and API key are not returned to the browser. Confirm the real Google AI Studio key, model access, quota, and network before retrying. This check is marked blocked, not passed.

### Example 3: ESM migration broke test imports

**Observed:** After setting backend `type` to `module`, old test files using `require()` failed with `ReferenceError`.  
**Fix:** Convert tests and backend modules to `import`/`export`; the backend Node test suite then passed.

### Example 4: Vite fallback port was blocked by CORS

**Observed:** Vite moved from occupied ports 5173/5174 to 5175, and the browser's health request was rejected because CORS only allowed 5173.  
**Fix:** In development only, allow localhost Vite fallback ports while preserving the configured frontend origin; production remains restricted to `FRONTEND_URL`. The browser health request then returned HTTP 200 with MongoDB connected.

## 15. Screenshots

No screenshots are included as test evidence. Add real screenshots after running the configured app:

- **Home page screenshot placeholder:** `docs/screenshots/home-page.png`
- **Interview setup screenshot placeholder:** `docs/screenshots/interview-setup.png`
- **Interview and answer feedback screenshot placeholder:** `docs/screenshots/interview-feedback.png`
- **Final report screenshot placeholder:** `docs/screenshots/final-report.png`

## 16. Conclusion

The project now contains a routed React frontend, Fetch-based API client, Express ES module backend, prompt versions, Mongoose-backed session model, adaptive question flow, answer evaluation, and report calculation from saved evaluations. Automated tests cover the prompt and report rules. A successful real Gemini-backed session remains dependent on correcting or verifying external API access.

## 17. Future Scope

- Verify Gemini connectivity with a valid key/model and add a credential-backed integration test.
- Add authentication and private ownership for saved interview sessions.
- Add semantic similarity checks for near-duplicate questions beyond normalized exact matching.
- Add speech input, timed sessions, and optional answer history export.
- Add report trend comparison across multiple sessions.
- Add automated integration tests with an isolated MongoDB test database and controlled Gemini mocks.
