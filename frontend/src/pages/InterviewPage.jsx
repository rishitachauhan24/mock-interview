import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getInterview,
  requestFinalReport,
  requestNextQuestion,
  submitAnswer,
} from '../services/api.js';

export default function InterviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function refreshSession() {
    const result = await getInterview(id);
    setSession(result.data);
    setAnswer(result.data.questions.at(-1)?.answer || '');
  }

  useEffect(() => {
    sessionStorage.setItem('currentInterviewId', id);
    getInterview(id)
      .then((result) => {
        setSession(result.data);
        setAnswer(result.data.questions.at(-1)?.answer || '');
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  const currentQuestion = session?.questions.at(-1);
  const hasEvaluation = Boolean(currentQuestion?.evaluation);
  const isLastQuestion = Boolean(
    session && session.questions.length >= session.totalQuestions
  );
  const progressPercent = session
    ? Math.round((session.progress.attempted / session.totalQuestions) * 100)
    : 0;

  async function handleContinue(event) {
    event.preventDefault();

    if (!hasEvaluation && !answer.trim()) {
      setError('Please enter an answer before submitting.');
      return;
    }

    setWorking(true);
    setError('');
    try {
      if (!hasEvaluation) {
        await submitAnswer(id, answer.trim());
        await refreshSession();
      }

      if (isLastQuestion) {
        const report = await requestFinalReport(id);
        navigate(`/report/${id}`, { state: { report } });
      } else {
        await requestNextQuestion(id);
        await refreshSession();
        setAnswer('');
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setWorking(false);
    }
  }

  if (loading) {
    return (
      <main className="page-width workflow-page">
        <p className="loading-line">
          <span className="spinner" /> Loading saved interview…
        </p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="page-width workflow-page">
        <p className="alert alert-error" role="alert">{error}</p>
        <Link className="button button-secondary" to="/setup" style={{ marginTop: '16px', display: 'inline-flex' }}>
          Start a new interview
        </Link>
      </main>
    );
  }

  const evaluation = currentQuestion?.evaluation;

  return (
    <main className="page-width interview-page">
      {/* Top bar */}
      <div className="interview-topline">
        <div>
          <p className="eyebrow">{session.jobRole.toUpperCase()}</p>
          <p className="interview-meta">
            {session.difficulty} difficulty · {session.totalQuestions} questions total
          </p>
        </div>
        <div className="question-counter">
          <span className="question-counter-current">{currentQuestion.questionNumber}</span>
          <span className="question-counter-sep">/</span>
          <span>{session.totalQuestions}</span>
        </div>
      </div>

      {/* Progress */}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${progressPercent}% complete`}
      >
        <span style={{ width: `${progressPercent}%` }} />
      </div>

      {/* Question */}
      <section className="question-panel" aria-labelledby="question-title">
        <p className="eyebrow">
          QUESTION {currentQuestion.questionNumber} · {currentQuestion.difficulty.toUpperCase()}
        </p>
        <h1 id="question-title">{currentQuestion.question}</h1>
      </section>

      {/* Evaluation OR Answer form */}
      {hasEvaluation ? (
        <section className="feedback-panel" aria-labelledby="feedback-title">
          <div className="feedback-heading">
            <div>
              <p className="eyebrow">YOUR ANSWER REVIEW</p>
              <h2 id="feedback-title" style={{ display: 'none' }}>Feedback</h2>
            </div>
            <div className="feedback-score-display">
              <span className="feedback-score-number">{evaluation.score}</span>
              <span className="feedback-score-denom">/ 10 overall</span>
            </div>
            <span className="saved-label">✓ SAVED</span>
          </div>

          {/* Score Grid */}
          <div className="score-grid">
            {[
              ['Technical', evaluation.technicalCorrectness],
              ['Conceptual', evaluation.conceptualUnderstanding],
              ['Clarity', evaluation.clarity],
              ['Complete', evaluation.completeness],
            ].map(([label, score]) => (
              <div className="score-item" key={label}>
                <span>{label}</span>
                <strong>
                  {score}<small> / 10</small>
                </strong>
              </div>
            ))}
          </div>

          {/* Strengths & Improvements */}
          <div className="feedback-columns">
            <div className="feedback-col feedback-col-strengths">
              <h3>✅ Strengths</h3>
              <ul>
                {evaluation.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="feedback-col feedback-col-improvements">
              <h3>⚡ Areas to Improve</h3>
              <ul>
                {evaluation.improvements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sample Answer */}
          <div className="sample-answer">
            <h3>💡 Improved Sample Answer</h3>
            <p>{evaluation.improvedAnswer}</p>
          </div>
        </section>
      ) : (
        <form className="answer-form" onSubmit={handleContinue} style={{ marginTop: '24px' }}>
          <label className="field-label" htmlFor="student-answer">Your Answer</label>
          <textarea
            id="student-answer"
            rows="8"
            maxLength="6000"
            placeholder="Explain your approach and the reasoning behind it…"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            required
          />
          <div className="textarea-meta">
            <span>Be specific — explain your reasoning clearly.</span>
            <span>{answer.length} / 6000</span>
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <button
            className="button button-primary button-wide"
            disabled={working || !answer.trim()}
            type="submit"
            style={{ minHeight: '52px', fontSize: '15px' }}
          >
            {working
              ? <><span className="spinner" /> {isLastQuestion ? 'Submitting your interview…' : 'Saving answer and loading next question…'}</>
              : <>{isLastQuestion ? 'Submit Interview' : 'Next Question'} <span aria-hidden="true">→</span></>
            }
          </button>
        </form>
      )}

      {/* Next button after evaluation */}
      {hasEvaluation && (
        <div className="next-row">
          {error && <p className="alert alert-error" role="alert" style={{ flex: 1 }}>{error}</p>}
          <button
            className="button button-primary"
            disabled={working}
            onClick={handleContinue}
            type="button"
            style={{ minHeight: '52px', fontSize: '15px' }}
          >
            {working
              ? <><span className="spinner" /> {isLastQuestion ? 'Preparing report…' : 'Loading next question…'}</>
              : <>{isLastQuestion ? 'Submit Interview' : 'Next Question'} <span aria-hidden="true">→</span></>
            }
          </button>
        </div>
      )}

      <p className="session-progress">
        {session.progress.attempted} of {session.totalQuestions} questions evaluated
      </p>
    </main>
  );
}