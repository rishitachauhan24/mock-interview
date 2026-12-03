const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Could not reach the server. Check that the backend is running.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(
        `Backend returned a non-JSON response (HTTP ${response.status}). Check VITE_API_BASE_URL.`,
      );
    }
    throw new Error('Backend returned an invalid response.');
  }

  if (!response.ok) {
    throw new Error(payload.message || `The request failed (HTTP ${response.status}).`);
  }

  return payload;
}

function post(path, body) {
  return request(path, { method: 'POST', body: JSON.stringify(body) });
}

export function startInterview(options) {
  return post('/interview/start', options);
}

export function getInterview(id) {
  return request(`/interview/${encodeURIComponent(id)}`);
}

export function submitAnswer(sessionId, studentAnswer) {
  return post('/interview/evaluate-answer', { sessionId, studentAnswer });
}

export function requestNextQuestion(sessionId) {
  return post('/interview/next-question', { sessionId });
}

export function requestFinalReport(sessionId) {
  return post('/interview/final-report', { sessionId });
}