import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import SetupPage from './pages/SetupPage.jsx';
import InterviewPage from './pages/InterviewPage.jsx';
import ReportPage from './pages/ReportPage.jsx';

function SiteHeader() {
  const location = useLocation();
  const isInterview = location.pathname.startsWith('/interview/');

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="Mock Interview Assistant home">
        <span className="brand-mark" aria-hidden="true">MI</span>
        <span>Mock Interview Assistant</span>
      </Link>
      <div className="header-meta">
        <span>BCA 303</span>
        {isInterview && (
          <span className="header-live">
            <i aria-hidden="true" />
            Interview in progress
          </span>
        )}
      </div>
    </header>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <SiteHeader />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/interview/:id" element={<InterviewPage />} />
        <Route path="/report/:id" element={<ReportPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}