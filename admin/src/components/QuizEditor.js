import React, { useState, useEffect, useCallback } from 'react';
import QuestionForm from './QuestionForm';

function QuizEditor({ quizId, onSave, api }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [newQuestionType, setNewQuestionType] = useState('mcq');

  const [quizName, setQuizName] = useState('');
  const [questionsPerSet, setQuestionsPerSet] = useState(5);
  const [numSets, setNumSets] = useState(3);
  const [passingPercentage, setPassingPercentage] = useState(75);
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [quizTimerMinutes, setQuizTimerMinutes] = useState(0);

  const [questions, setQuestions] = useState([]);
  const [currentSetTab, setCurrentSetTab] = useState(1);

  const isEditing = !!quizId;

  // If editing, fetch existing quiz data
  useEffect(() => {
    if (isEditing) {
      setLoading(true);
      Promise.all([
        api.get(`quizzes/${quizId}`),
        api.get(`quizzes/${quizId}/questions`)
      ]).then(([quizRes, questionsRes]) => {
        const q = quizRes.data;
        setQuizName(q.quiz_name);
        setQuestionsPerSet(q.questions_per_set);
        setNumSets(q.num_sets);
        setPassingPercentage(q.passing_percentage);
        setMaxAttempts(q.max_attempts);
        setQuizTimerMinutes(q.quiz_timer_minutes || 0);
        
        // ** FIX IS HERE **
        // The REST API already decodes the JSON. We just need to use it.
        // We also ensure 'data' is an object, not null.
        const loadedQuestions = questionsRes.data.map(q => ({
          ...q,
          // 'data' is already an object from the REST API
          data: q.data || {} 
        }));
        setQuestions(loadedQuestions);

        setStep(2);
        setLoading(false);
      }).catch(err => {
        setError('Failed to load quiz data.');
        console.error(err);
        setLoading(false);
      });
    }
  }, [quizId, isEditing, api]);

  const handleNextStep = () => {
    if (quizName.trim() === '') {
        alert('Please enter a quiz name.');
        return;
    }
    setStep(2);
  };

  const handleSaveQuiz = async () => {
    setLoading(true);
    setError(null);
    try {
      const quizData = {
        name: quizName,
        questionsPerSet: parseInt(questionsPerSet, 10),
        numSets: parseInt(numSets, 10),
        passingPercentage: parseInt(passingPercentage, 10),
        maxAttempts: parseInt(maxAttempts, 10),
        quizTimerMinutes: parseInt(quizTimerMinutes, 10) || 0,
      };

      let currentQuizId = quizId;

      if (isEditing) {
        // Update existing quiz
        await api.put(`quizzes/${currentQuizId}`, quizData);
      } else {
        // Create new quiz
        const response = await api.post('quizzes', quizData);
        currentQuizId = response.data.quiz_id;
        if (!currentQuizId) {
            throw new Error('Failed to create quiz, no ID returned.');
        }
      }

      // Save All Questions
      await api.post(`quizzes/${currentQuizId}/questions`, { questions });
      
      setLoading(false);
      alert('Quiz saved successfully!');
      onSave(); // Go back to dashboard

    } catch (err) {
      setLoading(false);
      const errorMsg = err.response?.data?.message || err.message;
      setError(`Failed to save quiz: ${errorMsg}`);
      console.error(err);
    }
  };

  // --- Question Management ---
  const addQuestion = () => {
    const type = newQuestionType;
    const newQuestion = {
      id: `temp-${Date.now()}`,
      set: currentSetTab,
      type: type,
      text: '',
      marks: 1,
      data: {
        options: [{ text: '' }, { text: '' }],
        answer: type === 'tf' ? 'True' : '',
      },
    };
    
    if (type === 'fill') {
        newQuestion.data.options = []; // Not needed for fill
    }

    setQuestions([...questions, newQuestion]);
  };

  const updateQuestion = useCallback((id, field, value) => {
    setQuestions(qs => qs.map(q =>
      q.id === id ? { ...q, [field]: value } : q
    ));
  }, []);
  
  const updateQuestionData = useCallback((id, dataField, value) => {
     setQuestions(qs => qs.map(q =>
      q.id === id ? { ...q, data: { ...q.data, [dataField]: value } } : q
    ));
  }, []);

  const deleteQuestion = useCallback((id) => {
    if (window.confirm('Are you sure you want to delete this question?')) {
      setQuestions(qs => qs.filter(q => q.id !== id));
    }
  }, []);

  // --- Render ---
  if (loading && isEditing) return <div className="loading">Loading Quiz Editor...</div>;
  
  const setTabs = Array.from({ length: numSets }, (_, i) => i + 1);
  const questionsForCurrentSet = questions.filter(q => q.set === currentSetTab);

  return (
    <div className="quiz-editor">
      {error && <div className="error">{error}</div>}
      
      {step === 1 && (
        <div className="qm-card wizard-step">
          <h2>{isEditing ? 'Update Quiz Settings' : 'Step 1: Quiz Details'}</h2>
          
          <label>Quiz Name</label>
          <input
            type="text"
            value={quizName}
            onChange={(e) => setQuizName(e.target.value)}
            placeholder="e.g., Final Biology Exam"
          />
          
          <label>Questions per Set</label>
          <input
            type="number"
            value={questionsPerSet}
            onChange={(e) => setQuestionsPerSet(e.target.value)}
            min="1"
          />
          
          <label>Number of Sets (for randomization)</label>
          <input
            type="number"
            value={numSets}
            onChange={(e) => setNumSets(e.target.value)}
            min="1"
          />
          
          <label>Passing Percentage (%)</label>
          <input
            type="number"
            value={passingPercentage}
            onChange={(e) => setPassingPercentage(e.target.value)}
            min="1" max="100"
          />
          
          <label>Max Attempts</label>
          <input
            type="number"
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
            min="1"
          />

          <label>Quiz Timer (in minutes)</label>
          <input
            type="number"
            value={quizTimerMinutes}
            onChange={(e) => setQuizTimerMinutes(e.target.value)}
            min="0"
          />
          <small>Set to 0 to disable the timer.</small>
          
          <button onClick={handleNextStep} className="qm-button-primary">
            {isEditing ? 'Next: Edit Questions &rarr;' : 'Next: Add Questions &rarr;'}
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="question-editor">
          <h2>{isEditing ? `Editing: ${quizName}` : 'Step 2: Add Questions'}</h2>
          <div className="qm-card">
            <nav className="set-tabs">
              {setTabs.map(setNum => (
                <button
                  key={setNum}
                  className={`tab ${currentSetTab === setNum ? 'active' : ''}`}
                  onClick={() => setCurrentSetTab(setNum)}
                >
                  Set {setNum}
                </button>
              ))}
            </nav>
            
            <div className="question-list">
              {questionsForCurrentSet.length === 0 && (
                <p style={{textAlign: 'center', padding: '20px'}}>No questions in this set yet.</p>
              )}
              {questionsForCurrentSet.map((q, index) => (
                <QuestionForm
                  key={q.id}
                  question={q}
                  index={index}
                  onUpdate={updateQuestion}
                  onUpdateData={updateQuestionData}
                  onDelete={deleteQuestion}
                />
              ))}
            </div>
            
            <footer className="add-question-footer">
              <span>Add New:</span>
              <select value={newQuestionType} onChange={e => setNewQuestionType(e.target.value)}>
                <option value="mcq">Multiple Choice</option>
                <option value="tf">True/False</option>
                <option value="fill">Fill in the Blanks</option>
              </select>
              <button onClick={addQuestion} className="qm-button-primary">+ Add Question</button>
            </footer>
          </div>
          
          <button onClick={handleSaveQuiz} className="qm-button-primary save-quiz" disabled={loading}>
            {loading ? 'Saving...' : (isEditing ? 'Save All Changes' : 'Save All and Finish')}
          </button>
        </div>
      )}
    </div>
  );
}

export default QuizEditor;

