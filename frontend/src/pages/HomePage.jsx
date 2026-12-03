import { Link } from 'react-router-dom';

const featureList = [
  {
    id: '01',
    icon: '🎯',
    iconClass: 'feature-icon-1',
    title: 'Role-aware questions',
    description: 'Questions are dynamically generated for the specific role and difficulty level you choose.',
  },
  {
    id: '02',
    icon: '📊',
    iconClass: 'feature-icon-2',
    title: 'Detailed answer feedback',
    description: 'Get scored on 4 criteria — technical correctness, understanding, clarity, and completeness.',
  },
  {
    id: '03',
    icon: '📋',
    iconClass: 'feature-icon-3',
    title: 'Full session report',
    description: 'Your final report summarizes strengths, weak areas, and personalized preparation steps.',
  },
];

const steps = [
  { num: '01', title: 'Set your focus', desc: 'Select a job role, difficulty level, and how many questions you want.' },
  { num: '02', title: 'Answer thoughtfully', desc: 'Work through AI-generated role-specific questions at your own pace.' },
  { num: '03', title: 'Learn from review', desc: 'Use your scores, strengths, and recommendations to level up.' },
];

export default function HomePage() {
  return (
    <main>
      {/* ---- Hero ---- */}
      <section className="home-hero page-width">
        <div className="hero-copy">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            AI-Powered · BCA 303 · Prompt Engineering
          </div>
          <h1>Practice for the interview that moves you forward.</h1>
          <p className="hero-description">
            Mock Interview Assistant gives you a focused place to rehearse technical
            interviews, understand your gaps, and prepare your best answers with
            real AI feedback.
          </p>
          <div className="hero-cta-group">
            <Link className="button button-primary" to="/setup">
              Start an interview <span aria-hidden="true">→</span>
            </Link>
            <Link className="button button-secondary" to="/setup">
              See how it works
            </Link>
          </div>
          <p className="hero-note">
            Free to use · No sign-up required · AI-powered feedback
          </p>
        </div>

        <div className="hero-visual">
          <div className="hero-card">
            <div className="hero-card-header">
              <div className="hero-card-dots">
                <span /><span /><span />
              </div>
              <span className="hero-card-label">Live Interview Session</span>
            </div>
            <p className="hero-question-label">Question 2 of 5 · Frontend Developer</p>
            <p className="hero-question">
              How would you optimize the performance of a React application with large component trees?
            </p>
            <div className="hero-score-row">
              {[['8.5', 'Technical'], ['7.0', 'Clarity'], ['9.0', 'Complete']].map(([score, label]) => (
                <div className="hero-score-chip" key={label}>
                  <strong>{score}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="hero-progress-bar">
              <div className="hero-progress-fill" />
            </div>
          </div>

          <div className="hero-stats">
            {[['5+', 'Job Roles'], ['3', 'Difficulty Levels'], ['AI', 'Powered']].map(([val, label]) => (
              <div className="hero-stat" key={label}>
                <strong>{val}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Objective Band ---- */}
      <section className="objective-band">
        <div className="page-width objective-grid">
          <p className="eyebrow">THE OBJECTIVE</p>
          <p className="objective-copy">
            Turn prompt engineering into a <strong>practical learning experience</strong>: select a
            job role, interview with Gemini AI, and leave with specific feedback based on
            what you actually answered.
          </p>
        </div>
      </section>

      {/* ---- How it works ---- */}
      <section className="page-width content-section" aria-labelledby="how-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A SIMPLE PRACTICE LOOP</p>
            <h2 id="how-title">How it works</h2>
          </div>
          <p>One question at a time, with your progress kept together.</p>
        </div>
        <ol className="steps-list">
          {steps.map(({ num, title, desc }) => (
            <li key={num}>
              <div className="step-number">{num}</div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---- Features ---- */}
      <section className="feature-band">
        <div className="page-width content-section" aria-labelledby="features-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">BUILT AROUND PRACTICE</p>
              <h2 id="features-title">Features</h2>
            </div>
          </div>
          <div className="feature-list">
            {featureList.map(({ id, icon, iconClass, title, description }) => (
              <article className="feature-row" key={id}>
                <div className={`feature-icon ${iconClass}`}>{icon}</div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="site-footer page-width">
        <span>AI-POWERED MOCK INTERVIEW ASSISTANT</span>
        <span>BCA 303 · 2026</span>
      </footer>
    </main>
  );
}