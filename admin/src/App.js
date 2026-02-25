import React, { useState } from 'react';
import './App.css';
import QuizList from './components/QuizList';
import QuizEditor from './components/QuizEditor';
import Results from './components/Results';

const App = () => {
  // Views: 'list', 'edit', 'create', 'results'
  const [view, setView] = useState('list');
  const [currentQuizId, setCurrentQuizId] = useState(null);

  // Global Notification State
  const [notification, setNotification] = useState(null);

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCreateNew = () => {
    setCurrentQuizId(null);
    setView('create');
  };

  const handleEdit = (id) => {
    setCurrentQuizId(id);
    setView('edit');
  };

  const handleViewResults = () => {
    setView('results');
  };

  const handleBack = () => {
    setView('list');
    setCurrentQuizId(null);
  };

  return (
    <div className="qm-admin-app">
      <header className="qm-header">
        <div className="qm-brand">
          <h1>Quiz Maker Pro</h1>
        </div>
        <nav className="qm-nav">
          <button
            className={view === 'list' || view === 'create' || view === 'edit' ? 'active' : ''}
            onClick={() => setView('list')}
          >
            Quizzes
          </button>
          <button
            className={view === 'results' ? 'active' : ''}
            onClick={() => setView('results')}
          >
            Results
          </button>
        </nav>
      </header>

      {notification && (
        <div className={`qm-notification qm-badge-${notification.type}`} style={{
          position: 'fixed', top: '50px', right: '50px', padding: '1rem', borderRadius: '8px',
          backgroundColor: notification.type === 'danger' ? '#fee2e2' : '#d1fae5',
          color: notification.type === 'danger' ? '#991b1b' : '#065f46',
          zIndex: 1000, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
        }}>
          {notification.msg}
        </div>
      )}

      <main className="qm-main">
        {view === 'list' && (
          <QuizList
            onCreateNew={handleCreateNew}
            onEdit={handleEdit}
            showNotification={showNotification}
          />
        )}

        {(view === 'create' || view === 'edit') && (
          <QuizEditor
            quizId={currentQuizId}
            onBack={handleBack}
            onSaveSuccess={(msg) => {
              showNotification(msg, 'success');
              handleBack();
            }}
          />
        )}

        {view === 'results' && (
          <Results
            onBack={handleBack}
          />
        )}
      </main>
    </div>
  );
};

export default App;
