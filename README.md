# AI-Powered Mock Interview Assistant

BCA 303 - Introduction to Prompt Engineering project.

## Current project scope

- Phase 1: Separate React/Vite frontend and Express backend setup.
- Phase 2: Express server, MongoDB connection, health API, and error handling.
- Phase 3: Backend-only Gemini integration with a JSON response helper.
- Phase 4: Three independently selectable prompt versions for question generation and answer evaluation.
- Phase 5: Validated AI interview question generation using optimized prompt V3.
- Phase 6: AI answer evaluation with four validated scores and a server-calculated average.
- Phase 7: MongoDB-backed interview sessions, adaptive next questions, and a final report from saved evaluations.
- Frontend: Home, setup, interview, feedback, and report screens connected with Fetch and React Router.

## Project structure

```text
Mock Interview/
|-- frontend/
|   |-- src/
|   |   |-- assets/       Static images and other frontend assets
|   |   |-- components/   Reusable React UI components
|   |   |-- pages/        Home, setup, interview, and report screens
|   |   |-- services/     Native Fetch API client
|   |   `-- styles/       Normal CSS files
|   |-- .env              Frontend API URL only; no secrets
|   |-- package.json      React, Router, Axios, and Vite scripts
|   `-- vite.config.js    Vite configuration
|-- backend/
|   |-- prompts/          Versioned prompt builder functions
|   |-- src/
|   |   |-- config/       MongoDB connection setup
|   |   |-- controllers/  Interview request handlers
|   |   |-- middleware/   API error handling
|   |   |-- routes/       Health, Gemini, prompt, and interview routes
|   |   |-- models/       Mongoose Interview model
|   |   |-- services/     Gemini and interview-session workflows
|   |   `-- server.js     Express app and startup
|   |-- tests/            Prompt, evaluation, and session/report tests
|   |-- .env              Private server/database/Gemini settings
|   |-- .env.example      Safe environment variable template
|   `-- package.json      Backend dependencies and scripts
|-- .gitignore
`-- README.md
```

## Prerequisites and installation

- Node.js 22 or newer and npm
- MongoDB (local or Atlas)
- Gemini API key from Google AI Studio

Install frontend and backend dependencies from the project root:

```powershell
cd frontend
npm install
cd ..\backend
npm install
```

The official `@google/genai` SDK is already listed in `backend/package.json`.

## Environment variables

Keep actual values in `backend/.env`, which is ignored by both Git ignore files. Copy `backend/.env.example` and replace its placeholders. Required settings:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Do not put the Gemini key in the frontend or in any `VITE_` variable. The frontend `.env` only contains the non-secret API base URL.

## Run the application

Open two terminals from the project root.

Frontend:

```powershell
cd frontend
npm run dev
```

Vite prints its URL, normally `http://localhost:5173`.

Backend:

```powershell
cd backend
npm run dev
```

The backend connects to MongoDB before it starts listening; if the database is unavailable or `MONGODB_URI` is missing, startup fails instead of reporting a ready API. The API normally listens on `http://localhost:5000`. If that port is in use, set a different `PORT` in `backend/.env` and update `VITE_API_BASE_URL` in `frontend/.env` to match. The development server watches `.env` and reloads when its settings change.

Backend modules use JavaScript ES modules. The frontend uses native `fetch()`; Axios is not a frontend dependency.

## Prompt endpoints

All prompt requests use `POST` and a JSON body. The optional `version` accepts `v1`, `v2`, or `v3`; if omitted, V3 is selected.

Question generation: `http://localhost:5000/api/prompts/question`

```json
{
	"version": "v2",
	"jobRole": "Backend Developer",
	"difficulty": "medium",
	"questionNumber": 1,
	"previousPerformance": {},
	"previousQuestions": []
}
```

For V1, only `jobRole` is required. V2 also uses `difficulty`. V3 uses all fields, with defaults of `medium` difficulty and question number `1` when omitted.

Answer evaluation: `http://localhost:5000/api/prompts/evaluate`

```json
{
	"version": "v3",
	"jobRole": "Backend Developer",
	"difficulty": "medium",
	"question": "What is an API?",
	"answer": "An API lets software systems communicate."
}
```

Evaluation returns an overall score out of 10, individual scores for technical correctness, conceptual understanding, clarity of explanation, and completeness, plus strengths, areas of improvement, and an improved sample answer.

Use Postman with method `POST`, header `Content-Type: application/json`, and one of the JSON bodies above. The version can be changed to test each prompt independently. The older Gemini connectivity test remains available at `POST /api/gemini/test`; the database/server health check is `GET /api/health`.

## Prompt refinement comparison

- V1 (Basic): Short role-based question and simple answer-evaluation instructions.
- V2 (Role-based detailed): Adds experienced interviewer context and difficulty; evaluation requests separate criterion scores.
- V3 (Optimized, default): Adds question number and prior performance/history, avoids repeated questions, adapts difficulty, defines strict scoring, and requires JSON-only output.

Prompt builder tests run without calling Gemini:

```powershell
cd backend
npm test
```

## Generate an interview question

Phase 5 endpoint: `POST http://localhost:5000/api/interview/generate-question`

In Postman, choose `POST`, set `Content-Type: application/json`, select **Body > raw > JSON**, then send:

```json
{
	"jobRole": "Backend Developer",
	"difficulty": "Medium",
	"questionNumber": 1,
	"previousPerformance": {}
}
```

Supported roles are `Frontend Developer`, `Backend Developer`, `Full Stack Developer`, `Python Developer`, and `Java Developer`. Difficulty must be `Easy`, `Medium`, or `Hard`; `questionNumber` must be a positive integer; `previousPerformance` must be a JSON object. The endpoint always uses optimized prompt V3 and asks Gemini for exactly one question.

Successful response format:

```json
{
	"success": true,
	"data": {
		"question": "How would you design a REST API for managing user accounts?",
		"jobRole": "Backend Developer",
		"difficulty": "Medium",
		"questionNumber": 1
	}
}
```

Invalid inputs return HTTP 400. Gemini failures return a generic HTTP 502 message; API keys and provider credentials are not included in responses. The handler is implemented in `backend/src/controllers/interviewController.js`, mounted through `backend/src/routes/interviewRoutes.js`, and registered by `backend/src/server.js`.

## Evaluate an interview answer

Phase 6 endpoint: `POST http://localhost:5000/api/interview/evaluate-answer`

The session flow starts with `/api/interview/start` below. To evaluate its current unanswered question, send the session ID and answer; the backend loads the role, difficulty, and question from MongoDB, so the client cannot replace the actual question.

```json
{
	"sessionId": "SESSION_ID_FROM_START_RESPONSE",
	"studentAnswer": "An API allows software systems to communicate."
}
```

`studentAnswer` must contain non-whitespace text. The backend uses evaluation prompt V3 and saves the answer, all four scores, feedback, and improved answer to MongoDB. Each score is validated in the 0–10 range; the backend calculates `score` as the average.

Successful response format:

```json
{
	"success": true,
	"sessionId": "SESSION_ID_FROM_START_RESPONSE",
	"questionNumber": 1,
	"score": 8,
	"technicalCorrectness": 8,
	"conceptualUnderstanding": 8,
	"clarity": 9,
	"completeness": 7,
	"strengths": ["Clear explanation"],
	"improvements": ["Add a practical example"],
	"improvedAnswer": "An API defines how software systems communicate through agreed requests and responses."
}
```

Invalid request data returns HTTP 400. Invalid AI output or Gemini API failures return a safe HTTP 502 response. The final score is calculated by the backend, not copied from Gemini's overall score.

## Interview session and final report

Start a session in Postman with `POST http://localhost:5000/api/interview/start` and JSON body:

```json
{
	"jobRole": "Backend Developer",
	"difficulty": "Medium",
	"totalQuestions": 5
}
```

Choose `totalQuestions` as `5`, `10`, or `15`. The response contains a MongoDB `sessionId`, the first question, and the target count. Save that ID for the rest of the session. The React setup page does this automatically.

After evaluating the current question, request the next one with `POST http://localhost:5000/api/interview/next-question`:

```json
{
	"sessionId": "SESSION_ID_FROM_START_RESPONSE"
}
```

The next question is generated from the saved role, selected difficulty, previous questions, and actual saved evaluation scores. The API blocks a next-question request until the current question has an answer and evaluation. Exact repeated questions are rejected and retried once; the prompt also instructs Gemini not to repeat or closely rephrase previous questions.

Once every generated question has been answered and evaluated, request `POST http://localhost:5000/api/interview/final-report`:

```json
{
	"sessionId": "SESSION_ID_FROM_START_RESPONSE"
}
```

The final report uses the session's stored role, difficulty, answers, scores, strengths, and improvement feedback. It returns `totalQuestionsAttempted`, the average of saved question scores, an overall summary, strengths, weak areas, and preparation recommendations. A report is rejected with HTTP 409 until exactly the selected number of questions have all been answered and evaluated. A completed report is saved and returned again if requested more than once.

Retrieve or resume a saved session with `GET http://localhost:5000/api/interview/SESSION_ID`. The frontend calls this endpoint after navigation or a page reload.

`backend/src/models/Interview.js` stores the session and question/evaluation history. `backend/src/services/interviewSessionService.js` owns persistence, next-question context, duplicate checks, adaptive difficulty, score calculations, and report generation. The session controller and routes connect these operations to Express. MongoDB must be reachable for these endpoints.

The academic report, including architecture, development prompts, prompt comparison, API guide, test status, debugging examples, and screenshot placeholders, is in [docs/ACADEMIC_REPORT.md](docs/ACADEMIC_REPORT.md).