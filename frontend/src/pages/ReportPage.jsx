import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getInterview } from '../services/api.js';

export default function ReportPage() {
  const { id } = useParams();
  const location = useLocation();
  const [report, setReport] = useState(location.state?.report || null);
  const [loading, setLoading] = useState(!location.state?.report);
  const [error, setError] = useState('');

  useEffect(() => {
    if (report) return;
    getInterview(id)
      .then((result) => {
        if (!result.data.finalReport) {
          throw new Error('This interview does not have a completed report yet.');
        }
        setReport(result.data.finalReport);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id, report]);

  if (loading) {
    return (
      <main className="page-width workflow-page">
        <p className="loading-line">
          <span className="spinner" /> Loading your report…
        </p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="page-width workflow-page">
        <p className="alert alert-error" role="alert">{error || 'Report unavailable.'}</p>
        <Link className="button button-secondary" to="/" style={{ marginTop: '16px', display: 'inline-flex' }}>
          Return home
        </Link>
      </main>
    );
  }

  /* Score color based on value */
  const scoreColor = report.averageScore >= 8
    ? 'var(--color-success)'
    : report.averageScore >= 6
    ? 'var(--color-warning)'
    : 'var(--color-danger)';

  const performanceLabel = report.averageScore >= 8
    ? '🏆 Excellent'
    : report.averageScore >= 6
    ? '📈 Developing'
    : '📚 Keep Practicing';

  return (
    <main className="page-width report-page">
      <p className="eyebrow">INTERVIEW COMPLETE · {report.jobRole.toUpperCase()}</p>

      {/* Heading & Score */}
      <div className="report-heading">
        <div>
          <h1>Your practice, reviewed.</h1>
          <p>
            {report.difficulty} session · {report.totalQuestionsAttempted} questions evaluated
          </p>
        </div>
        <div className="average-score-card">
          <span className="average-score-label">Average Score</span>
          <span className="average-score-number" style={{ color: scoreColor, WebkitTextFillColor: scoreColor }}>
            {report.averageScore}
          </span>
          <span className="average-score-denom">/ 10 · {performanceLabel}</span>
        </div>
      </div>

      {/* Summary */}
      <section className="summary-panel" aria-label="Overall performance">
        <p className="eyebrow">OVERALL PERFORMANCE</p>
        <p>{report.overallPerformanceSummary}</p>
      </section>

      {/* Strengths & Weak Areas */}
      <div className="report-columns">
        <section className="report-col report-col-strengths" aria-label="Strengths">
          <p className="eyebrow">WHAT'S WORKING</p>
          <h2>Strengths</h2>
          <ul className="report-list">
            {report.strengths.map((item) => (
              <li key={item}>
                <span className="report-list-bullet" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="report-col report-col-weaknesses" aria-label="Areas to improve">
          <p className="eyebrow">NEXT AREAS TO BUILD</p>
          <h2>Weak Areas</h2>
          <ul className="report-list">
            {report.weakAreas.map((item) => (
              <li key={item}>
                <span className="report-list-bullet" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Recommendations */}
      <section className="recommendations" aria-label="Preparation recommendations">
        <p className="eyebrow">YOUR NEXT PRACTICE STEPS</p>
        <h2>Preparation Recommendations</h2>
        <ol>
          {report.preparationRecommendations.map((item, index) => (
            <li key={`${index}-${item}`}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {item}
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <Link className="button button-primary" to="/setup">
          Practice Again <span aria-hidden="true">→</span>
        </Link>
        <Link className="button button-secondary" to="/">
          Back to Home
        </Link>
      </div>
    </main>
  );
}