jQuery(document).ready(function ($) {
  const container = $('#qm-quiz-container');
  if (!container.length) return;

  // Data from attributes
  const quizId = container.data('quiz-id');
  const courseId = container.data('course-id');
  const lessonId = container.data('lesson-id'); // Make sure PHP passes this
  const setId = container.data('set-id');
  const attemptNum = container.data('attempt-num');
  const durationMinutes = parseInt(container.data('timer')) || 0;

  // Parse Questions
  let questions = [];
  try {
    questions = JSON.parse($('#qm-quiz-data').html());
  } catch (e) {
    console.error('Failed to parse questions', e);
    return;
  }

  // State
  let currentQuestionIndex = 0;
  let userAnswers = {}; // { question_id: answer_value }
  let timerInterval;
  let timeRemaining = durationMinutes * 60; // seconds
  let timeTaken = 0;

  // Elements
  const startScreen = $('#qm-start-screen');
  const quizMain = $('#qm-quiz-main');
  const resultsScreen = $('#qm-results-screen');
  const questionWrapper = $('#qm-question-wrapper');
  const nextBtn = $('#qm-next-btn');
  const submitBtn = $('#qm-submit-btn');
  const progressIndicator = $('#qm-progress-indicator');
  const timerDisplay = $('#qm-timer-display span');

  // Init
  init();

  function init() {
    startScreen.html(`
            <div class="qm-start-title">${container.data('quiz-name')}</div>
            <p>Questions: ${questions.length} | Passing: ${container.data('passing-percent')}%</p>
            <p>Time Limit: ${durationMinutes > 0 ? durationMinutes + ' mins' : 'None'}</p>
            <button class="qm-btn" id="qm-start-btn">Start Quiz</button>
        `);

    $('#qm-start-btn').on('click', startQuiz);
    nextBtn.on('click', nextQuestion);
    submitBtn.on('click', submitQuiz);
  }

  function startQuiz() {
    startScreen.hide();
    quizMain.fadeIn();
    loadQuestion(0);
    if (durationMinutes > 0) {
      startTimer();
    } else {
      $('#qm-timer-display').hide();
    }
  }

  function startTimer() {
    timerDisplay.text(formatTime(timeRemaining));
    timerInterval = setInterval(() => {
      timeRemaining--;
      timeTaken++;
      timerDisplay.text(formatTime(timeRemaining));
      if (timeRemaining <= 0) {
        clearInterval(timerInterval);
        submitQuiz(); // Auto submit
      }
    }, 1000);
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function loadQuestion(index) {
    currentQuestionIndex = index;
    const q = questions[index];
    const qData = q.question_data || {}; // Ensure object

    let html = `<div class="qm-question-text">${index + 1}. ${q.question_text}</div>`;
    html += `<div class="qm-options-container">`;

    // Safe Options Access
    const options = qData.options || [];

    // Debugging
    if (!options || options.length === 0) {
      console.warn('No options found for question:', q.question_id);
      // Fallback: If it's a multiple choice/TF but no options, maybe show a warning or text input?
      // Or maybe legacy data had 'options' as an array of strings?
      // Check if we have an array of strings
      if (Array.isArray(qData) && typeof qData[0] === 'string') {
        // Legacy handling? - Unlikely based on my code reading but good for safety
      }
    }

    // Render Inputs based on type
    if (q.question_type === 'single_choice' || q.question_type === 'true_false') {
      if (options.length > 0) {
        options.forEach((opt, i) => {
          // Robustly get text
          const text = (typeof opt === 'string') ? opt : (opt.text || '');
          const isSelected = userAnswers[q.question_id] === text;
          html += `
                        <div class="qm-option ${isSelected ? 'selected' : ''}" data-val="${text}">
                            <input type="radio" class="qm-radio" name="q_${q.question_id}" value="${text}" ${isSelected ? 'checked' : ''}>
                            <span>${text}</span>
                        </div>
                     `;
        });
      } else {
        html += `<p style="color:red; font-size:0.8rem;">Error: No options defined for this question.</p>`;
      }
    } else if (q.question_type === 'multiple_choice') {
      if (options.length > 0) {
        options.forEach((opt, i) => {
          const text = (typeof opt === 'string') ? opt : (opt.text || '');
          const currentAns = userAnswers[q.question_id] || [];
          const isSelected = currentAns.includes(text);
          html += `
                        <div class="qm-option ${isSelected ? 'selected' : ''}" data-val="${text}" data-multi="true">
                            <input type="checkbox" class="qm-checkbox" value="${text}" ${isSelected ? 'checked' : ''}>
                            <span>${text}</span>
                        </div>
                     `;
        });
      } else {
        html += `<p style="color:red; font-size:0.8rem;">Error: No options defined for this question.</p>`;
      }
    } else if (q.question_type === 'text') {
      const val = userAnswers[q.question_id] || '';
      html += `<input type="text" class="qm-text-input" placeholder="Type your answer..." value="${val}">`;
    }

    html += `</div>`;
    questionWrapper.html(html);

    // Update progress
    const total = questions.length;
    const current = index + 1;
    const percent = Math.round((current / total) * 100);

    $('#qm-progress-text').text(`Question ${current} of ${total}`);
    $('#qm-progress-percent').text(`${percent}%`);
    $('#qm-progress-bar').css('width', `${percent}%`);

    // Handle Next/Submit Buttons
    if (index === questions.length - 1) {
      nextBtn.hide();
      submitBtn.show();
    } else {
      nextBtn.show();
      submitBtn.hide();
    }

    bindOptionsEvents(q);
  }

  function bindOptionsEvents(q) {
    // Single Choice / True False
    $('.qm-option').not('[data-multi]').on('click', function () {
      const val = $(this).data('val');
      userAnswers[q.question_id] = val;

      // Visual Update
      $('.qm-option').removeClass('selected');
      $('.qm-option input').prop('checked', false);
      $(this).addClass('selected');
      $(this).find('input').prop('checked', true);
    });

    // Multiple Choice
    $('.qm-option[data-multi]').on('click', function (e) {
      // Prevent double triggering if clicked on input itself
      if (e.target.tagName === 'INPUT') return;

      const checkbox = $(this).find('input');
      const isChecked = !checkbox.prop('checked');
      checkbox.prop('checked', isChecked);

      if (isChecked) $(this).addClass('selected');
      else $(this).removeClass('selected');

      updateMultiAnswer(q.question_id);
    });

    $('.qm-checkbox').on('change', function () {
      const parent = $(this).closest('.qm-option');
      if ($(this).prop('checked')) parent.addClass('selected');
      else parent.removeClass('selected');
      updateMultiAnswer(q.question_id);
    });

    // Text Input
    $('.qm-text-input').on('input', function () {
      userAnswers[q.question_id] = $(this).val();
    });
  }

  function updateMultiAnswer(qid) {
    const selected = [];
    $(`.qm-option[data-multi] input:checked`).each(function () {
      selected.push($(this).val());
    });
    userAnswers[qid] = selected;
  }

  function nextQuestion() {
    if (currentQuestionIndex < questions.length - 1) {
      loadQuestion(currentQuestionIndex + 1);
    }
  }

  function submitQuiz() {
    clearInterval(timerInterval);
    submitBtn.text('Submitting...').prop('disabled', true);

    // Collect shown question IDs
    const shownQuestionIds = questions.map(q => q.question_id);

    // Prepare Data
    const data = {
      action: 'submit_quiz_attempt',
      nonce: quizMakerFrontend.nonce,
      quiz_id: quizId,
      course_id: courseId,
      lesson_id: lessonId,
      set_id: setId,
      attempt_num: attemptNum,
      time_taken: timeTaken,
      answers: userAnswers,
      shown_questions: shownQuestionIds
    };

    $.post(quizMakerFrontend.ajax_url, data, function (response) {
      if (response.success) {
        showResults(response.data);
      } else {
        alert('Error: ' + response.data.message);
        submitBtn.text('Submit Quiz').prop('disabled', false);
      }
    }).fail(function () {
      alert('Server Error. Please checks your connection.');
      submitBtn.text('Submit Quiz').prop('disabled', false);
    });
  }

  function showResults(data) {
    quizMain.hide();
    resultsScreen.fadeIn();

    const statusClass = data.status === 'pass' ? 'qm-pass-text' : 'qm-fail-text';
    const circleClass = data.status === 'pass' ? 'pass' : 'fail';
    const statusText = data.status === 'pass' ? 'Passed!' : 'Failed';

    let html = `
            <div class="qm-results-card">
                <div class="qm-score-circle ${circleClass}">
                    ${data.percentage}%
                </div>
                <div class="${statusClass}">${statusText}</div>
                <p>You scored <strong>${data.score}</strong> out of <strong>${data.total_marks}</strong>.</p>
                <div style="margin-top: 2rem;">
        `;

    if (data.can_retry) {
      html += `<button class="qm-btn" onclick="location.reload()">Retry Quiz</button>`;
    }

    if (data.lesson_completed) {
      html += `<p style="margin-top: 1rem; color: #10b981;">Lesson Marked Completed!</p>`;
    }

    html += `</div></div>`;

    resultsScreen.html(html);
  }
});
