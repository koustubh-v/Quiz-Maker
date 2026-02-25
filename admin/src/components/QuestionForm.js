import React, { useState, useEffect } from 'react';

const QUESTION_TYPES = [
  { value: 'single_choice', label: 'Single Choice' },
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'text', label: 'Short Answer' }
];

const QuestionForm = ({ question, index, isNew, onAdd, onChange, onDelete, defaultSet }) => {
  // Local state for the form
  const [qData, setQData] = useState({
    text: '',
    type: 'single_choice',
    marks: 1,
    set: defaultSet || 1,
    data: { options: [], answer: '' } // generic structure
  });

  const [expanded, setExpanded] = useState(isNew ? true : false);

  useEffect(() => {
    if (question) {
      setQData(question);
    } else {
      // Defaults for new
      setQData({
        text: '',
        type: 'single_choice',
        marks: 1,
        set: defaultSet || 1,
        data: {
          options: [
            { text: 'Option 1', isCorrect: false },
            { text: 'Option 2', isCorrect: false }
          ], answer: ''
        }
      });
    }
  }, [question, defaultSet]);

  const handleChange = (field, value) => {
    const newData = { ...qData, [field]: value };
    setQData(newData);
    if (!isNew && onChange) onChange(newData);
  };

  const handleOptionChange = (optIndex, field, value) => {
    const newOptions = [...(qData.data.options || [])];
    newOptions[optIndex] = { ...newOptions[optIndex], [field]: value };

    // If single choice or boolean, ensure only one is correct (optional UI helper)
    if (field === 'isCorrect' && value === true && (qData.type === 'single_choice' || qData.type === 'true_false')) {
      newOptions.forEach((o, i) => {
        if (i !== optIndex) o.isCorrect = false;
      });
    }

    const newData = { ...qData, data: { ...qData.data, options: newOptions } };
    setQData(newData);
    if (!isNew && onChange) onChange(newData);
  };

  const addOption = () => {
    const newOptions = [...(qData.data.options || []), { text: '', isCorrect: false }];
    const newData = { ...qData, data: { ...qData.data, options: newOptions } };
    setQData(newData);
    if (!isNew && onChange) onChange(newData);
  };

  const removeOption = (idx) => {
    const newOptions = [...(qData.data.options || [])].filter((_, i) => i !== idx);
    const newData = { ...qData, data: { ...qData.data, options: newOptions } };
    setQData(newData);
    if (!isNew && onChange) onChange(newData);
  };

  const handleAddClick = () => {
    if (!qData.text) return alert('Question text is required');
    onAdd(qData);
    // Reset form
    setQData({
      text: '',
      type: 'single_choice',
      marks: 1,
      set: defaultSet || 1,
      data: {
        options: [
          { text: 'Option 1', isCorrect: false },
          { text: 'Option 2', isCorrect: false }
        ], answer: ''
      }
    });
  };

  // --- Render Helpers ---

  const renderOptionsEditor = () => {
    if (qData.type === 'text') {
      return (
        <div className="qm-form-group">
          <label className="qm-label">Correct Answer (Keyword)</label>
          <input
            className="qm-input"
            value={qData.data.answer || ''}
            onChange={(e) => {
              const newData = { ...qData, data: { ...qData.data, answer: e.target.value } };
              setQData(newData);
              if (!isNew && onChange) onChange(newData);
            }}
          />
        </div>
      );
    }

    // Choice based
    return (
      <div className="qm-options-list">
        <label className="qm-label">Options</label>
        {(qData.data.options || []).map((opt, i) => (
          <div className="qm-option-row" key={i}>
            <input
              type="checkbox" // Or radio if single choice, but checkbox is easier to manage generically
              checked={opt.isCorrect}
              onChange={(e) => handleOptionChange(i, 'isCorrect', e.target.checked)}
              title="Mark as Correct"
              style={{ width: '20px', height: '20px' }}
            />
            <input
              className="qm-input"
              value={opt.text}
              onChange={(e) => handleOptionChange(i, 'text', e.target.value)}
              placeholder={`Option ${i + 1}`}
            />
            <button className="qm-btn qm-btn-danger qm-btn-icon" onClick={() => removeOption(i)}>
              &times;
            </button>
          </div>
        ))}
        <button className="qm-btn qm-btn-secondary qm-btn-sm" onClick={addOption} style={{ width: 'max-content' }}>
          + Add Option
        </button>
      </div>
    );
  };


  if (isNew) {
    return (
      <div className="qm-question-item" style={{ border: '2px dashed var(--qm-border)', background: '#f8fafc' }}>
        <div className="qm-question-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div className="qm-form-group">
              <label className="qm-label">Question Text</label>
              <textarea
                className="qm-textarea"
                value={qData.text}
                onChange={(e) => handleChange('text', e.target.value)}
                rows={2}
              />
            </div>
            <div className="qm-form-group">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label className="qm-label">Type</label>
                  <select
                    className="qm-select"
                    value={qData.type}
                    onChange={(e) => handleChange('type', e.target.value)}
                  >
                    {QUESTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div style={{ width: '80px' }}>
                  <label className="qm-label">Set #</label>
                  <input
                    className="qm-input"
                    type="number"
                    value={qData.set}
                    onChange={(e) => handleChange('set', parseInt(e.target.value))}
                  />
                </div>
                <div style={{ width: '80px' }}>
                  <label className="qm-label">Marks</label>
                  <input
                    className="qm-input"
                    type="number"
                    value={qData.marks}
                    onChange={(e) => handleChange('marks', parseInt(e.target.value))}
                  />
                </div>
              </div>
              {renderOptionsEditor()}
            </div>
          </div>
          <button className="qm-btn qm-btn-primary" onClick={handleAddClick}>Add Question</button>
        </div>
      </div>
    );
  }

  // Existing Item
  return (
    <div className="qm-question-item">
      <div className="qm-question-header" onClick={() => setExpanded(!expanded)}>
        <div>
          <strong>Q{index + 1}:</strong> {qData.text.substring(0, 50)}...
          <span className="qm-badge qm-badge-neutral" style={{ marginLeft: '10px' }}>Set {qData.set}</span>
          <span className="qm-badge qm-badge-neutral" style={{ marginLeft: '5px' }}>{qData.type}</span>
        </div>
        <div>
          <button className="qm-btn qm-btn-danger qm-btn-sm" onClick={(e) => { e.stopPropagation(); onDelete(); }}>Delete</button>
          <span style={{ marginLeft: '10px', fontSize: '1.2rem' }}>{expanded ? '−' : '+'}</span>
        </div>
      </div>

      {expanded && (
        <div className="qm-question-body">
          <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '1rem' }}>
            <div className="qm-form-group">
              <label className="qm-label">Question Text</label>
              <textarea
                className="qm-textarea"
                value={qData.text}
                onChange={(e) => handleChange('text', e.target.value)}
                rows={2}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div>
                <label className="qm-label">Set #</label>
                <input className="qm-input" type="number" value={qData.set} onChange={(e) => handleChange('set', parseInt(e.target.value))} />
              </div>
              <div>
                <label className="qm-label">Marks</label>
                <input className="qm-input" type="number" value={qData.marks} onChange={(e) => handleChange('marks', parseInt(e.target.value))} />
              </div>
              <div>
                <label className="qm-label">Type</label>
                <select className="qm-select" value={qData.type} onChange={(e) => handleChange('type', e.target.value)}>
                  {QUESTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
            </div>
          </div>
          {renderOptionsEditor()}
        </div>
      )}
    </div>
  );
};

export default QuestionForm;