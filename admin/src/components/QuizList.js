import React from 'react';

function QuizList({ quizzes, onNewQuiz, onEditQuiz, onViewResults, onDeleteQuiz, loading }) {
  
  const handleCopy = (shortcode) => {
    navigator.clipboard.writeText(shortcode).then(() => {
      alert('Shortcode copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy text: ', err);
    });
  };

  return (
    <div className="quiz-list">
      <div className="qm-card-header">
        <h2>Your Quizzes</h2>
        <button onClick={onNewQuiz} className="qm-button-primary">
          + Create New Quiz
        </button>
      </div>
      <div className="qm-card">
        {quizzes.length === 0 ? (
          <p style={{ padding: '20px', textAlign: 'center' }}>You haven't created any quizzes yet. Get started!</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Quiz Name</th>
                <th>Shortcode</th>
                <th>Questions/Set</th>
                <th>Sets</th>
                <th>Pass %</th>
                <th>Attempts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map(quiz => (
                <tr key={quiz.quiz_id}>
                  <td>{quiz.quiz_name}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <input 
                        type="text" 
                        value={`[quiz_maker id="${quiz.quiz_id}"]`} 
                        readOnly 
                        style={{ padding: '5px', fontSize: '0.9em' }}
                      />
                      <button 
                        onClick={() => handleCopy(`[quiz_maker id="${quiz.quiz_id}"]`)}
                        className="qm-button-secondary"
                        style={{ padding: '5px 10px' }}
                      >
                        Copy
                      </button>
                    </div>
                  </td>
                  <td>{quiz.questions_per_set}</td>
                  <td>{quiz.num_sets}</td>
                  <td>{quiz.passing_percentage}%</td>
                  <td>{quiz.max_attempts}</td>
                  <td className="actions">
                    <button 
                      onClick={() => onEditQuiz(quiz.quiz_id)} 
                      className="qm-button-icon" 
                      title="Edit"
                      disabled={loading}
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => onViewResults(quiz.quiz_id)} 
                      className="qm-button-icon" 
                      title="Results"
                      disabled={loading}
                    >
                      Results
                    </button>
                    {/* --- NEW DELETE BUTTON --- */}
                    <button 
                      onClick={() => onDeleteQuiz(quiz.quiz_id)} 
                      className="qm-button-danger" 
                      title="Delete"
                      style={{ padding: '5px 10px' }}
                      disabled={loading}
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
    </div>
  );
}

export default QuizList;

