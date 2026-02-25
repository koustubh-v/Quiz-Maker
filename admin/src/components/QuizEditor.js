import React, { useState, useEffect } from 'react';
import api from '../api';
import QuestionForm from './QuestionForm';

const QuizEditor = ({ quizId, onBack, onSaveSuccess }) => {
  const [activeTab, setActiveTab] = useState('settings');
  const [activeSetTab, setActiveSetTab] = useState(1); // For Questions Tab
  const [loading, setLoading] = useState(false);

  // Quiz Settings State
  const [settings, setSettings] = useState({
    name: '',
    questionsPerSet: 10,
    numSets: 1,
    passingPercentage: 75,
    maxAttempts: 3,
    quizTimerMinutes: 0
  });

  // Questions State
  const [questions, setQuestions] = useState([]); // All questions
  const [isQuestionsDirty, setIsQuestionsDirty] = useState(false);

  // Load data if editing
  useEffect(() => {
    const loadQuizData = async () => {
      setLoading(true);
      try {
        const quiz = await api.get(`quizzes/${quizId}`);
        setSettings({
          name: quiz.quiz_name,
          questionsPerSet: parseInt(quiz.questions_per_set) || 10,
          numSets: parseInt(quiz.num_sets) || 1,
          passingPercentage: quiz.passing_percentage,
          maxAttempts: quiz.max_attempts,
          quizTimerMinutes: quiz.quiz_timer_minutes || 0
        });

        const qs = await api.get(`quizzes/${quizId}/questions`);
        setQuestions(qs.map(q => ({
          id: q.id,
          set: parseInt(q.set_number) || 1,
          text: q.question_text,
          type: q.question_type,
          marks: q.marks,
          data: q.data
        })));
      } catch (error) {
        console.error(error);
        alert('Failed to load quiz data');
      } finally {
        setLoading(false);
      }
    };

    if (quizId) {
      loadQuizData();
    }
  }, [quizId]);

  const handleSettingsChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveSettings = async () => {
    if (!settings.name) return alert('Quiz Name is required');

    // Validate Sets
    if (settings.numSets < 1) return alert('Number of sets must be at least 1');

    setLoading(true);
    try {
      if (quizId) {
        await api.put(`quizzes/${quizId}`, settings);
        alert('Settings updated successfully.');
      } else {
        await api.post('quizzes', settings);
        onSaveSuccess('Quiz Created. You can now add questions.');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveQuestions = async () => {
    if (!quizId) return alert('Please save settings first.');

    setLoading(true);
    try {
      await api.post(`quizzes/${quizId}/questions`, { questions });
      setIsQuestionsDirty(false);
      alert('Questions saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Error saving questions.');
    } finally {
      setLoading(false);
    }
  };

  // Question Management
  const addQuestion = (qData) => {
    const newQ = { ...qData, set: activeSetTab };
    setQuestions([...questions, newQ]);
    setIsQuestionsDirty(true);
  };

  const updateQuestion = (realIndex, qData) => {
    const newQs = [...questions];
    newQs[realIndex] = qData;
    setQuestions(newQs);
    setIsQuestionsDirty(true);
  };

  const deleteQuestion = (realIndex) => {
    if (!window.confirm('Delete this question?')) return;
    const newQs = questions.filter((_, i) => i !== realIndex);
    setQuestions(newQs);
    setIsQuestionsDirty(true);
  };

  // Filter questions for current set tab
  const getQuestionsForSet = (setNum) => {
    return questions
      .map((q, index) => ({ ...q, originalIndex: index })) // Keep track of original index
      .filter(q => q.set === setNum);
  };

  const currentSetQuestions = getQuestionsForSet(activeSetTab);

  // Ensure we don't have a tab selected higher than numSets.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (activeSetTab > settings.numSets) {
      setActiveSetTab(1);
    }
  }, [settings.numSets]); // intentionally omit activeSetTab to prevent infinite loop

  if (loading && !settings.name && quizId) return <div className="qm-loader">Loading Quiz Data...</div>;

  return (
    <div className="qm-container">
      <div className="qm-header">
        <h2>{quizId ? 'Edit Quiz' : 'Create New Quiz'}</h2>
        <button className="qm-btn qm-btn-secondary" onClick={onBack}>
          &larr; Back
        </button>
      </div>

      <div className="qm-card-columns" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: '1.5rem', alignItems: 'start' }}>

        {/* LEFT COLUMN: EDITOR */}
        <div className="qm-card">
          <div className="qm-tabs">
            <div
              className={`qm-tab ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              Settings
            </div>
            {quizId && (
              <div
                className={`qm-tab ${activeTab === 'questions' ? 'active' : ''}`}
                onClick={() => setActiveTab('questions')}
              >
                Questions ({questions.length})
              </div>
            )}
          </div>

          {activeTab === 'settings' && (
            <div className="qm-settings-form">
              <div className="qm-form-group">
                <label className="qm-label">Quiz Name</label>
                <input
                  className="qm-input"
                  name="name"
                  value={settings.name}
                  onChange={handleSettingsChange}
                  placeholder="Enter quiz title..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="qm-form-group">
                  <label className="qm-label">Number of Sets</label>
                  <input
                    className="qm-input"
                    type="number"
                    min="1"
                    name="numSets"
                    value={settings.numSets}
                    onChange={handleSettingsChange}
                  />
                </div>
                <div className="qm-form-group">
                  <label className="qm-label">Questions Per Set</label>
                  <input
                    className="qm-input"
                    type="number"
                    min="1"
                    name="questionsPerSet"
                    value={settings.questionsPerSet}
                    onChange={handleSettingsChange}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div className="qm-form-group">
                  <label className="qm-label">Passing %</label>
                  <input
                    className="qm-input"
                    type="number"
                    min="0" max="100"
                    name="passingPercentage"
                    value={settings.passingPercentage}
                    onChange={handleSettingsChange}
                  />
                </div>
                <div className="qm-form-group">
                  <label className="qm-label">Max Attempts</label>
                  <input
                    className="qm-input"
                    type="number"
                    min="0"
                    name="maxAttempts"
                    value={settings.maxAttempts}
                    onChange={handleSettingsChange}
                  />
                </div>
                <div className="qm-form-group">
                  <label className="qm-label">Timer (Minutes)</label>
                  <input
                    className="qm-input"
                    type="number"
                    min="0"
                    name="quizTimerMinutes"
                    value={settings.quizTimerMinutes}
                    onChange={handleSettingsChange}
                  />
                </div>
              </div>

              <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                <button className="qm-btn qm-btn-primary" onClick={handleSaveSettings} disabled={loading}>
                  {loading ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'questions' && quizId && (
            <div className="qm-questions-manager">
              {/* SUB TABS FOR SETS */}
              <div className="qm-set-tabs" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', overflowX: 'auto' }}>
                {Array.from({ length: settings.numSets }, (_, i) => i + 1).map(setNum => (
                  <button
                    key={setNum}
                    className={`qm-btn ${activeSetTab === setNum ? 'qm-btn-primary' : 'qm-btn-secondary'}`}
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem' }}
                    onClick={() => setActiveSetTab(setNum)}
                  >
                    Set {setNum} ({getQuestionsForSet(setNum).length})
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0 }}>Questions in Set {activeSetTab}</h3>
                <button
                  className="qm-btn qm-btn-primary qm-btn-sm"
                  onClick={handleSaveQuestions}
                  disabled={!isQuestionsDirty || loading}
                >
                  {loading ? 'Saving...' : (isQuestionsDirty ? 'Save All Questions' : 'Questions Saved')}
                </button>
              </div>

              {/* List of existing questions for this set */}
              <div style={{ maxHeight: '500px', overflowY: 'auto', marginBottom: '2rem' }}>
                {currentSetQuestions.length === 0 && <p className="qm-text-muted">No questions in this set yet.</p>}

                {currentSetQuestions.map((q) => (
                  <QuestionForm
                    key={q.originalIndex}
                    index={q.originalIndex}
                    question={q}
                    onChange={(newQ) => updateQuestion(q.originalIndex, newQ)}
                    onDelete={() => deleteQuestion(q.originalIndex)}
                    defaultSet={activeSetTab} // Force set
                  />
                ))}
              </div>

              {/* Add New Question Block */}
              <div style={{ borderTop: '2px dashed #e2e8f0', paddingTop: '1rem' }}>
                <h4>Add New Question to Set {activeSetTab}</h4>
                <QuestionForm
                  isNew={true}
                  onAdd={(newQ) => addQuestion(newQ)}
                  defaultSet={activeSetTab} // This ensures new question gets current set
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: HELP / INSTRUCTIONS */}
        <div className="qm-card" style={{ background: '#f8fafc' }}>
          <h4 style={{ marginTop: 0, marginBottom: '1rem' }}>Instructions</h4>
          <div style={{ fontSize: '0.9rem', color: '#475569', lineHeight: '1.6' }}>
            <p><strong>Sets Logic:</strong> Use sets to create different variations of the quiz.</p>
            <p>
              <span style={{ color: '#ef4444', fontWeight: 'bold' }}>Important:</span>
              Please ensure you add the <strong>SAME number of questions</strong> in each Set.
            </p>
            <p>Example:</p>
            <ul style={{ paddingLeft: '1.2rem', marginBottom: '1rem' }}>
              <li>Set 1: 5 Questions</li>
              <li>Set 2: 5 Questions</li>
              <li>Settings > Questions Per Set: 5</li>
            </ul>
            <p>
              If a user fails Attempt 1 (Set 1), they will get Set 2 on their next attempt.
            </p>
            <hr style={{ borderColor: '#e2e8f0', margin: '1rem 0' }} />
            <p><strong>Shortcode:</strong></p>
            <code style={{ background: '#fff', padding: '4px', border: '1px solid #e2e8f0', borderRadius: '4px', display: 'block', marginBottom: '0.5rem' }}>
              [quiz_maker id="{quizId || 'ID'}"]
            </code>
            <p>Place this code in any Post, Page, or Tutor LMS Lesson.</p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default QuizEditor;
