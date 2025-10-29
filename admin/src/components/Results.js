import React, { useState, useEffect } from 'react';

function Results({ quizId, onBack, api }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleDeleteAttempt = async (attemptId) => {
    if (window.confirm('Are you sure you want to delete this attempt? This will allow the user to retake the quiz.')) {
      try {
        await api.delete(`results/${attemptId}`);
        // Refresh results by removing the deleted one from state
        setResults(results.filter(result => result.attempt_id !== attemptId));
      } catch (err) {
        setError('Failed to delete attempt. ' + (err.response?.data?.message || err.message));
        console.error(err);
      }
    }
  };

  useEffect(() => {
    // --- THIS FUNCTION IS NOW MOVED INSIDE ---
    const fetchResults = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get(`quizzes/${quizId}/results`);
        setResults(response.data);
      } catch (err) {
        setError('Failed to fetch results. ' + (err.response?.data?.message || err.message));
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    // -----------------------------------------
    
    if (quizId) {
        fetchResults();
    }
  }, [quizId, api]); // We add `api` as a dependency

  if (loading) return <div className="loading">Loading results...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="qm-card">
      <div className="qm-card-header">
        <h2>Quiz Results</h2>
      </div>
      {error && <div className="error">{error}</div>}
      {results.length === 0 ? (
        <p style={{ padding: '20px', textAlign: 'center' }}>No attempts have been recorded for this quiz yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Score</th>
              <th>Percentage</th>
              <th>Status</th>
              <th>Attempt #</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {results.map(result => (
              <tr key={result.attempt_id}>
                <td>{result.student_name || 'Unknown User'}</td>
                <td>{result.score} / {result.total_marks}</td>
                <td>{((result.score / result.total_marks) * 100).toFixed(0)}%</td>
                <td>{result.is_pass ? <span style={{color: 'green'}}>Pass</span> : <span style={{color: 'red'}}>Fail</span>}</td>
                <td>{result.attempt_number}</td>
                <td>{new Date(result.attempt_time).toLocaleString()}</td>
                <td>
                  <button
                    onClick={() => handleDeleteAttempt(result.attempt_id)}
                    className="qm-button-danger"
                    style={{ padding: '5px 10px', fontSize: '0.9em' }}
                    title="Delete this attempt"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Results;

