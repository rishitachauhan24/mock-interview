import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { startInterview } from '../services/api.js';

const jobRoles = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Python Developer',
  'Java Developer',
];

const difficulties = [
  { label: 'Easy', emoji: '🟢', desc: 'Beginner friendly' },
  { label: 'Medium', emoji: '🟡', desc: 'Intermediate' },
  { label: 'Hard', emoji: '🔴', desc: 'Advanced' },
];

const questionCounts = [
  { count: 5, label: '5 questions', desc: '~15 min' },
  { count: 10, label: '10 questions', desc: '~30 min' },
  { count: 15, label: '15 questions', desc: '~45 min' },
];

export default function SetupPage() {
  const navigate = useNavigate();
  const [jobRole, setJobRole] = useState(jobRoles[0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const session = await startInterview({ jobRole, difficulty, totalQuestions });
      sessionStorage.setItem('currentInterviewId', session.sessionId);
      navigate(`/interview/${session.sessionId}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-width workflow-page setup-page">
      <Link className="back-link" to="/">← Back to home</Link>

      <section className="setup-intro">
        <p className="eyebrow">YOUR NEXT INTERVIEW STARTS HERE</p>
        <h1>Make the next interview <em>your best one.</em></h1>
        <p>Choose your role and pace. We’ll shape a focused practice session around you.</p>
      </section>

      <div className="setup-layout">
        <form className="setup-form" onSubmit={handleSubmit}>
          <div className="setup-form-heading">
            <span className="setup-form-icon" aria-hidden="true">✦</span>
            <div>
              <h2>Build your session</h2>
              <p>A few choices, then you’re ready to begin.</p>
            </div>
          </div>

          <label className="field-label" htmlFor="job-role">Job Role</label>
          <select
            id="job-role"
            value={jobRole}
            onChange={(e) => setJobRole(e.target.value)}
          >
            {jobRoles.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>

          <fieldset className="choice-fieldset">
            <legend className="field-label">Difficulty Level</legend>
            <div className="segmented-control">
              {difficulties.map(({ label, emoji, desc }) => (
                <button
                  key={label}
                  className={`segment${difficulty === label ? ' is-selected' : ''}`}
                  type="button"
                  aria-pressed={difficulty === label}
                  onClick={() => setDifficulty(label)}
                  title={desc}
                >
                  <span>{emoji}</span> {label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="choice-fieldset">
            <legend className="field-label">Questions in this session</legend>
            <div className="segmented-control">
              {questionCounts.map(({ count, label, desc }) => (
                <button
                  key={count}
                  className={`segment${totalQuestions === count ? ' is-selected' : ''}`}
                  type="button"
                  aria-pressed={totalQuestions === count}
                  onClick={() => setTotalQuestions(count)}
                >
                  <span className="question-count-option">
                    <span>{label}</span>
                    <span>{desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="alert alert-error" role="alert">{error}</p>
          )}

          <button
            className="button button-primary button-wide setup-submit"
            disabled={loading}
            type="submit"
          >
            {loading
              ? <><span className="spinner" /> Preparing your first question…</>
              : <>Start Interview <span aria-hidden="true">→</span></>
            }
          </button>

          <p className="form-footnote">
            Your session is saved as you go. You can return if this page reloads.
          </p>
        </form>

        <aside className="setup-preview" aria-label="Session preview">
          <div className="setup-preview-top">
            <span className="setup-preview-mark" aria-hidden="true">✦</span>
            <span>SESSION PREVIEW</span>
          </div>
          <p className="setup-preview-kicker">MADE FOR YOUR GOALS</p>
          <h2>Practice with purpose.</h2>
          <p className="setup-preview-copy">
            Thoughtful questions and helpful feedback, one step at a time.
          </p>

          <div className="setup-preview-role">
            <span>YOUR ROLE</span>
            <strong>{jobRole}</strong>
          </div>

          <div className="setup-preview-stats">
            <div>
              <strong>{difficulty}</strong>
              <span>Difficulty</span>
            </div>
            <div>
              <strong>{totalQuestions}</strong>
              <span>Questions</span>
            </div>
          </div>

          <div className="setup-preview-footer">
            <span className="setup-preview-clock" aria-hidden="true">◷</span>
            <div>
              <strong>Easy to fit into your day</strong>
              <span>{questionCounts.find(({ count }) => count === totalQuestions)?.desc} estimated</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}