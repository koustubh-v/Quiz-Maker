import React from 'react';

// Memoize the component so it only re-renders if its props change
function QuestionForm({ question, index, onUpdate, onUpdateData, onDelete }) {
  const { id, type, text, marks, data } = question;

  const handleOptionChange = (optIndex, value) => {
    const newOptions = [...data.options];
    newOptions[optIndex] = { text: value };
    onUpdateData(id, 'options', newOptions);
    
    // If this option was the correct answer, update the answer field too
    if (data.answer === data.options[optIndex].text) {
        onUpdateData(id, 'answer', value);
    }
  };

  const addOption = () => {
    onUpdateData(id, 'options', [...data.options, { text: '' }]);
  };
  
  const removeOption = (optIndex) => {
    if (data.options.length <= 2) {
        alert("A multiple choice question must have at least 2 options.");
        return;
    }
    const removedOption = data.options[optIndex];
    // If removing the correct answer, clear the answer
    if (data.answer === removedOption.text) {
        onUpdateData(id, 'answer', '');
    }
    onUpdateData(id, 'options', data.options.filter((_, i) => i !== optIndex));
  };
  
  const setCorrectAnswer = (value) => {
    onUpdateData(id, 'answer', value);
  };

  const renderQuestionBody = () => {
    switch (type) {
      case 'mcq':
        return (
          <>
            <label>Options (select the correct one):</label>
            {data.options.map((opt, i) => (
              <div key={i} className="option-row">
                <input
                  type="radio"
                  name={`correct_answer_${id}`}
                  checked={data.answer === opt.text}
                  onChange={() => setCorrectAnswer(opt.text)}
                  title="Mark as correct"
                />
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => handleOptionChange(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                />
                <button onClick={() => removeOption(i)} className="remove-option" title="Remove option">&times;</button>
              </div>
            ))}
            <button onClick={addOption} className="add-option">+ Add Option</button>
          </>
        );
      case 'tf':
        return (
          <div className="tf-options">
            <label>
              <input type="radio" name={`correct_answer_${id}`} checked={data.answer === 'True'} onChange={() => setCorrectAnswer('True')} /> True
            </label>
            <label>
              <input type="radio" name={`correct_answer_${id}`} checked={data.answer === 'False'} onChange={() => setCorrectAnswer('False')} /> False
            </label>
          </div>
        );
      case 'fill':
        return (
           <>
            <label>Correct Answer:</label>
            <input
              type="text"
              value={data.answer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              placeholder="Enter the exact correct answer"
            />
            <small style={{display: 'block', marginTop: '5px'}}>Use a pipe `|` to allow multiple correct answers (e.g., `answer1|answer2`)</small>
           </>
        );
      case 'match':
        return (
          <p><em>Matching question editor not yet implemented.</em></p>
        );
      default:
        return null;
    }
  };

  return (
    <div className="question-form">
      <header>
        <strong>{index + 1}. {type.toUpperCase()}</strong>
        <div className="question-toolbar">
          <label>Marks:</label>
          <input
            type="number"
            className="marks-input"
            value={marks}
            onChange={(e) => onUpdate(id, 'marks', parseInt(e.target.value, 10))}
            min="1"
          />
          <button onClick={() => onDelete(id)} className="qm-button-danger">&times; Delete</button>
        </div>
      </header>
      <div className="question-content">
        <label>Question Text:</label>
        <textarea
          value={text}
          onChange={(e) => onUpdate(id, 'text', e.target.value)}
          placeholder="Type your question here..."
        />
        {renderQuestionBody()}
      </div>
    </div>
  );
}

// Use React.memo for performance
export default React.memo(QuestionForm);