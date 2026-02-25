import React, { useEffect, useState } from 'react';
import api from '../api';

const QuizList = ({ onCreateNew, onEdit, showNotification }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      const data = await api.get('quizzes');
      setQuizzes(data);
    } catch (error) {
      console.error(error);
      showNotification('Failed to load quizzes', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;

    try {
      await api.delete(`quizzes/${id}`);
      setQuizzes(quizzes.filter(q => q.quiz_id !== id));
      showNotification('Quiz deleted successfully', 'success');
    } catch (error) {
      console.error(error);
      showNotification('Failed to delete quiz', 'danger');
    }
  };

  if (loading) return <div className="qm-loader">Loading Quizzes...</div>;

  return (
    <div className="qm-container">
      <div className="qm-header">
        <h2>All Quizzes</h2>
        <button className="qm-btn qm-btn-primary" onClick={onCreateNew}>
          + Create New Quiz
        </button>
      </div>

      {quizzes.length === 0 ? (
        <div className="qm-empty-state">
          <h3>No quizzes found.</h3>
          <p>Create your first quiz to get started!</p>
        </div>
      ) : (
        <div className="qm-card qm-table-wrapper">
          <table className="qm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Quiz Name</th>
                <th>Sets</th>
                <th>Questions / Set</th>
                <th>Shortcode</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map(quiz => (
                <tr key={quiz.quiz_id}>
                  <td>{quiz.quiz_id}</td>
                  <td><strong>{quiz.quiz_name}</strong></td>
                  <td>{quiz.num_sets}</td>
                  <td>{quiz.questions_per_set}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <code className="qm-badge qm-badge-neutral">
                        [quiz_maker id="{quiz.quiz_id}"]
                      </code>
                      <button
                        className="qm-btn qm-btn-sm"
                        title="Copy Shortcode"
                        onClick={() => {
                          navigator.clipboard.writeText(`[quiz_maker id="${quiz.quiz_id}"]`);
                          showNotification('Shortcode copied!', 'success');
                        }}
                      >
                        📋
                      </button>
                    </div>
                  </td>
                  <td>
                    <button
                      className="qm-btn qm-btn-secondary qm-btn-sm"
                      onClick={() => onEdit(quiz.quiz_id)}
                      style={{ marginRight: '0.5rem' }}
                    >
                      Edit
                    </button>
                    <button
                      className="qm-btn qm-btn-danger qm-btn-sm"
                      onClick={() => handleDelete(quiz.quiz_id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default QuizList;
