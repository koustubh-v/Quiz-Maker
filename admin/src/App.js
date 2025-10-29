import React, { useState, useEffect } from 'react';
import axios from 'axios';
import QuizList from './components/QuizList';
import QuizEditor from './components/QuizEditor';
import Results from './components/Results';

// Get API URL and Nonce from the data PHP passed to us
const { apiUrl, nonce } = window.quizMakerData || {};

// Configure axios to always send the nonce
const api = axios.create({
  baseURL: apiUrl,
  headers: {
    'X-WP-Nonce': nonce
  }
});

function App() {
  const [view, setView] = useState('list'); // 'list', 'new', 'edit', 'results'
  const [currentQuizId, setCurrentQuizId] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch all quizzes on load
  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('quizzes');
      setQuizzes(response.data);
    } catch (err) {
      setError('Failed to fetch quizzes. Please check the API.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // --- Navigation Handlers ---
  const goToDashboard = () => {
    setView('list');
    setCurrentQuizId(null);
    fetchQuizzes(); // Refresh list after editing/creating
  };

  const goToNewQuiz = () => {
    setView('new');
    setCurrentQuizId(null);
  };

  const goToEditQuiz = (id) => {
    setView('edit');
    setCurrentQuizId(id);
  };

  const goToResults = (id) => {
    setView('results');
    setCurrentQuizId(id);
  };

  // --- NEW: Delete Handler ---
  const handleDeleteQuiz = async (id) => {
    // We use window.confirm for a simple confirmation dialog
    if (window.confirm('Are you sure you want to delete this quiz? This will also delete all its questions and student results. This cannot be undone.')) {
      try {
        setLoading(true);
        setError(null);
        await api.delete(`quizzes/${id}`);
        // Remove quiz from state to update UI
        setQuizzes(quizzes.filter(quiz => quiz.quiz_id !== id));
      } catch (err) {
        setError('Failed to delete quiz.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  // --- Render Views ---
  const renderView = () => {
    if (loading && view === 'list') {
      return <div className="loading">Loading Quizzes...</div>;
    }

    if (error) {
      return <div className="error">{error}</div>;
    }

    switch (view) {
      case 'new':
        return <QuizEditor onSave={goToDashboard} api={api} />;
      case 'edit':
        return <QuizEditor quizId={currentQuizId} onSave={goToDashboard} api={api} />;
      case 'results':
        return <Results quizId={currentQuizId} onBack={goToDashboard} api={api} />;
      case 'list':
      default:
        return (
          <QuizList
            quizzes={quizzes}
            onNewQuiz={goToNewQuiz}
            onEditQuiz={goToEditQuiz}
            onViewResults={goToResults}
            onDeleteQuiz={handleDeleteQuiz} // Pass the new handler
            loading={loading} // Pass loading state
          />
        );
    }
  };

  return (
    <div className="quiz-maker-admin">
      <header className="qm-header">
        <h1>Quiz Maker</h1>
        {view !== 'list' && (
          <button onClick={goToDashboard} className="qm-button-secondary">
            &larr; Back to Dashboard
          </button>
        )}
      </header>
      <main className="qm-main">
        {renderView()}
      </main>
    </div>
  );
}

export default App;

