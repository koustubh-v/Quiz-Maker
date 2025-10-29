jQuery(document).ready(function ($) {
  const $container = $('#qm-quiz-container');
  if ($container.length === 0) return;

  // --- Quiz State ---
  let questions = [];
  let userAnswers = {};
  let currentQuestionIndex = 0;
  let quizTimer;
  let timeRemaining;

  // --- Quiz Settings ---
  const quizId = $container.data('quiz-id');
  const courseId = $container.data('course-id');
  const lessonId = $container.data('lesson-id'); // NEW
  const setId = $container.data('set-id');
  const attemptNum = $container.data('attempt-num');
  const timerMinutes = parseInt($container.data('timer'), 10);
  const quizName = $container.data('quiz-name');
  const totalQuestions = parseInt($container.data('total-questions'), 10);
  const passingPercent = parseInt($container.data('passing-percent'), 10);
  const maxAttempts = parseInt($container.data('max-attempts'), 10);
  const attemptCount = parseInt($container.data('attempt-count'), 10);

  // --- DOM Elements ---
  const $startScreen = $('#qm-start-screen');
  const $quizMain = $('#qm-quiz-main');
  const $resultsScreen = $('#qm-results-screen');
  const $questionWrapper = $('#qm-question-wrapper');
  const $nextBtn = $('#qm-next-btn');
  const $submitBtn = $('#qm-submit-btn');
  const $timerDisplay = $('#qm-timer-display span');
  const $progressIndicator = $('#qm-progress-indicator');

  // 1. Initialize: Build the Start Screen
  function init() {
    try {
      questions = JSON.parse($('#qm-quiz-data').html());
    } catch (e) {
      $startScreen.html('<div class="qm-error">Error loading quiz questions.</div>');
      return;
    }

    let guidelines = `
      <li>You have <strong>${maxAttempts}</strong> attempt(s) total. This is attempt <strong>#${attemptNum}</strong>.</li>
      <li>You must score <strong>${passingPercent}%</strong> or higher to pass.</li>
      <li>There are <strong>${totalQuestions}</strong> questions in this attempt.</li>
    `;

    if (timerMinutes > 0) {
      guidelines += `<li>You have <strong>${timerMinutes} ${timerMinutes > 1 ? 'minutes' : 'minute'}</strong> to complete the quiz.</li>`;
    }
    guidelines += `<li>Once you click "Next", you cannot go back.</li>`;
    guidelines += `<li>Your answers will be submitted automatically if the timer runs out.</li>`;

    $startScreen.html(`
      <h2 class="qm-quiz-name">${quizName}</h2>
      <p>Please review the guidelines before you begin:</p>
      <ul class="qm-guidelines">${guidelines}</ul>
      <button id="qm-start-button" class="qm-start-button">Start Quiz</button>
    `);
  }

  // 2. Start Quiz Action
  $('body').on('click', '#qm-start-button', function () {
    $startScreen.hide();
    $quizMain.show();
    showQuestion(currentQuestionIndex);
    
    if (timerMinutes > 0) {
      timeRemaining = timerMinutes * 60;
      startTimer();
    }
  });

  // 3. Show a specific question
  function showQuestion(index) {
    const q = questions[index];
    if (!q) return;

    // Save previous answer (if any)
    saveAnswer();
    
    let questionHtml = `<div class="qm-question-card active" data-question-id="${q.question_id}" data-type="${q.question_type}">`;
    questionHtml += `<div class="qm-question-header">Question ${index + 1} of ${totalQuestions}</div>`;
    questionHtml += `<div class="qm-question-text">${q.question_text}</div>`;
    questionHtml += `<div class="qm-question-body">${renderAnswerFields(q)}</div>`;
    questionHtml += `</div>`;

    $questionWrapper.html(questionHtml);
    $progressIndicator.text(`Question ${index + 1} of ${totalQuestions}`);

    // Restore saved answer
    if (userAnswers[q.question_id]) {
      const qType = q.question_type;
      const savedAnswer = userAnswers[q.question_id];
      if (qType === 'mcq' || qType === 'tf') {
        $(`input[name="question_${q.question_id}"][value="${CSS.escape(savedAnswer)}"]`).prop('checked', true);
      } else if (qType === 'fill') {
        $(`input[name="question_${q.question_id}"]`).val(savedAnswer);
      }
    }

    // Update buttons
    if (index === totalQuestions - 1) {
      $nextBtn.hide();
      $submitBtn.show();
    } else {
      $nextBtn.show();
      $submitBtn.hide();
    }
  }

  // 4. Render Answer Fields for a question
  function renderAnswerFields(question) {
    const qData = question.question_data;
    let fieldHtml = '';
    const qId = question.question_id;

    switch (question.question_type) {
      case 'mcq':
        const shuffledOptions = qData.options.sort(() => Math.random() - 0.5);
        shuffledOptions.forEach((opt) => {
          fieldHtml += `<label class="qm-option-label">
            <input type="radio" name="question_${qId}" value="${escapeHtml(opt.text)}">
            <span>${opt.text}</span>
          </label>`;
        });
        break;
      
      case 'tf':
        fieldHtml += `<label class="qm-option-label">
            <input type="radio" name="question_${qId}" value="True">
            <span>True</span>
          </label>`;
        fieldHtml += `<label class="qm-option-label">
            <input type="radio" name="question_${qId}" value="False">
            <span>False</span>
          </label>`;
        break;

      case 'fill':
        fieldHtml += `<input type="text" class="qm-fill-input" name="question_${qId}" placeholder="Type your answer...">`;
        break;

      default:
        fieldHtml = '<p><em>Question type not supported.</em></p>';
    }
    return fieldHtml;
  }

  // 5. "Next" Button Click
  $nextBtn.on('click', function () {
    if (!validateAnswer()) return;
    currentQuestionIndex++;
    if (currentQuestionIndex < totalQuestions) {
      showQuestion(currentQuestionIndex);
    }
  });

  // 6. "Submit" Button Click
  $submitBtn.on('click', function () {
    if (!validateAnswer()) return;
    if (confirm('Are you sure you want to submit your quiz?')) {
      submitQuiz();
    }
  });

  // 7. Timer Logic
  function startTimer() {
    $timerDisplay.parent().addClass('visible');
    quizTimer = setInterval(function () {
      timeRemaining--;
      const minutes = Math.floor(timeRemaining / 60);
      const seconds = timeRemaining % 60;
      $timerDisplay.text(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);

      if (timeRemaining <= 60) {
        $timerDisplay.parent().addClass('low-time');
      }

      if (timeRemaining <= 0) {
        clearInterval(quizTimer);
        alert('Time is up! Your quiz will be submitted automatically.');
        submitQuiz();
      }
    }, 1000);
  }

  // 8. Save the current answer
  function saveAnswer() {
    const $card = $('.qm-question-card.active');
    if ($card.length === 0) return;
    
    const qId = $card.data('question-id');
    const qType = $card.data('type');
    let answer = null;
    
    switch (qType) {
      case 'mcq':
      case 'tf':
        answer = $(`input[name="question_${qId}"]:checked`).val();
        break;
      case 'fill':
        answer = $(`input[name="question_${qId}"]`).val();
        break;
    }
    if (answer) {
        userAnswers[qId] = answer;
    }
  }

  // 9. Validate if an answer is selected
  function validateAnswer() {
    const $card = $('.qm-question-card.active');
    const qType = $card.data('type');
    let answerGiven = false;

    if (qType === 'mcq' || qType === 'tf') {
      answerGiven = $card.find('input[type="radio"]:checked').length > 0;
    } else if (qType === 'fill') {
      answerGiven = $card.find('input[type="text"]').val().trim() !== '';
    }
    
    if (!answerGiven) {
      alert('Please select an answer before proceeding.');
      return false;
    }
    return true;
  }

  // 10. Submit Quiz (AJAX)
  function submitQuiz() {
    // Final save before submit
    saveAnswer();
    
    clearInterval(quizTimer);
    $submitBtn.prop('disabled', true).text('Submitting...');
    $nextBtn.prop('disabled', true);
    
    $.ajax({
      type: 'POST',
      url: quizMakerFrontend.ajax_url,
      data: {
        action: 'submit_quiz_attempt',
        nonce: quizMakerFrontend.nonce,
        quiz_id: quizId,
        course_id: courseId,
        lesson_id: lessonId, // NEW
        set_id: setId,
        attempt_num: attemptNum,
        answers: userAnswers,
        time_taken: (timerMinutes * 60) - timeRemaining,
      },
      success: function (response) {
        if (response.success) {
          showResults(response.data);
        } else {
          alert('An error occurred: ' + (response.data?.message || 'Unknown error'));
        }
      },
      error: function () {
        alert('A server error occurred. Please try again.');
      },
    });
  }

  // 11. Show Results Screen
  function showResults(data) {
    let resultHtml = `<div class="qm-results-card">`;
    let attemptsLeft = maxAttempts - attemptNum;

    if (data.status === 'pass') {
      resultHtml += `<h2 class="qm-pass">Congratulations, You Passed!</h2>`;
      // Check if lesson was marked complete
      if (data.lesson_completed) {
        resultHtml += `<p class="qm-lesson-complete"><strong>Lesson Completed!</strong> The sidebar has been updated.</p>`;
      }
    } else {
      resultHtml += `<h2 class="qm-fail">You Did Not Pass</h2>`;
    }
    
    resultHtml += `
      <p class="qm-score">Your Score: <strong>${data.score} / ${data.total_marks}</strong> (${data.percentage}%)</p>
      <p>Passing Score: ${passingPercent}% or higher</p>
      <hr>
    `;
    
    if (data.can_retry) {
      resultHtml += `<p>You have ${attemptsLeft} attempt(s) remaining.</p>`;
      resultHtml += `<a href="" class="qm-button-retry">Retry Quiz</a>`;
    } else if (data.status === 'pass') {
      resultHtml += `<p>You have successfully completed this quiz.</p>`;
    } else {
      resultHtml += `<p>You have no attempts remaining.</p>`;
    }
    
    resultHtml += `</div>`;

    $quizMain.hide();
    $resultsScreen.html(resultHtml).show();
  }

  // Helper
  function escapeHtml(text) {
    if (text === undefined || text === null) return '';
    return text
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
  }

  // --- Start the App ---
  init();
});

