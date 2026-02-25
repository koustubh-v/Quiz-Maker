import React, { useState, useEffect } from 'react';
import api from '../api';

const Results = ({ onBack }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch quizzes for filter
  useEffect(() => {
    const loadQuizzes = async () => {
      try {
        const data = await api.get('quizzes');
        setQuizzes(data);
        if (data.length > 0) {
          setSelectedQuizId(data[0].quiz_id);
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadQuizzes();
  }, []);

  // Fetch results when quiz changes
  useEffect(() => {
    if (selectedQuizId) {
      fetchResults(selectedQuizId);
    } else {
      setResults([]);
    }
  }, [selectedQuizId]);

  const fetchResults = async (id) => {
    setLoading(true);
    try {
      const data = await api.get(`quizzes/${id}/results`);
      setResults(data);
    } catch (error) {
      console.error(error);
      alert('Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAttempt = async (attemptId) => {
    if (!window.confirm('Delete this attempt? The student will lose this history.')) return;
    try {
      await api.delete(`results/${attemptId}`);
      setResults(results.filter(r => r.attempt_id !== attemptId));
    } catch (error) {
      console.error(error);
      alert('Failed to delete attempt');
    }
  };

  return (
    <div className="qm-container">
      <div className="qm-header">
        <h2>Student Results</h2>
        <button className="qm-btn qm-btn-secondary" onClick={onBack}>
          &larr; Back to Dashboard
        </button>
      </div>

      <div className="qm-card" style={{ marginBottom: '2rem' }}>
        <div className="qm-form-group">
          <label className="qm-label">Select Quiz</label>
          <select
            className="qm-select"
            value={selectedQuizId}
            onChange={(e) => setSelectedQuizId(e.target.value)}
          >
            <option value="">-- Select a Quiz --</option>
            {quizzes.map(q => (
              <option key={q.quiz_id} value={q.quiz_id}>{q.quiz_name}</option>
            ))}
          </select>
        </div>
      </div>

      {selectedQuizId && (
        <div className="qm-card qm-table-wrapper">
          {loading ? (
            <div className="qm-loader">Loading Results...</div>
          ) : results.length === 0 ? (
            <div className="qm-empty-state">No attempts found for this quiz.</div>
          ) : (
            <table className="qm-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Status</th>
                  <th>Set #</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {results.map(r => (
                  <tr key={r.attempt_id}>
                    <td>{r.student_name}</td>
                    <td>{r.user_email}</td>
                    <td>{r.formatted_date}</td>
                    <td>{r.score} / {r.total_marks}</td>
                    <td>{r.percentage}%</td>
                    <td>
                      {r.is_pass ? (
                        <span className="qm-badge qm-badge-success">Passed</span>
                      ) : (
                        <span className="qm-badge qm-badge-fail">Failed</span>
                      )}
                    </td>
                    <td>{r.set_number_taken}</td>
                    <td>
                      <button
                        className="qm-btn qm-btn-danger qm-btn-sm"
                        onClick={() => handleDeleteAttempt(r.attempt_id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )).reverse()} {/* Show latest first if not already sorted, API filters desc though */}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default Results;
