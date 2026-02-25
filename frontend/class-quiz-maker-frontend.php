<?php
// frontend/class-quiz-maker-frontend.php
class Quiz_Maker_Frontend {
    public function __construct() {
        add_action( 'init', [ $this, 'register_shortcode' ] );
        add_action( 'wp_enqueue_scripts', [ $this, 'enqueue_frontend_scripts' ] );
    }
    
    public function register_shortcode() {
        add_shortcode( 'quiz_maker', [ $this, 'render_quiz' ] );
    }

    public function enqueue_frontend_scripts() {
        // We will only load these if the shortcode is present
    }

    public function render_quiz( $atts ) {
        $atts = shortcode_atts( [ 'id' => 0 ], $atts );
        $quiz_id = intval( $atts['id'] );
        $user_id = get_current_user_id();
        $lesson_id = get_the_ID(); // Get the current post ID, which is the lesson

        if ( ! $quiz_id || ! $user_id ) {
            return '';
        }

        // Get course ID for this lesson/topic
        $course_id = 0;
        if ( function_exists('tutor_utils') ) {
            $course_id = tutor_utils()->get_course_id_by_subcontent( $lesson_id );
        }

        // Only enqueue scripts if the shortcode is actually being rendered
        wp_enqueue_style( 'quiz-maker-frontend-style', QUIZ_MAKER_URL . 'frontend/assets/css/quiz-style.css', [], QUIZ_MAKER_VERSION );
        wp_enqueue_script( 'quiz-maker-frontend-js', QUIZ_MAKER_URL . 'frontend/assets/js/quiz-frontend.js', ['jquery'], QUIZ_MAKER_VERSION, true );
        wp_localize_script( 'quiz-maker-frontend-js', 'quizMakerFrontend', [
            'ajax_url' => admin_url( 'admin-ajax.php' ),
            'nonce'    => wp_create_nonce( 'quiz_maker_submit' ),
        ]);

        if ( $course_id > 0 && function_exists('tutor_utils') && ! tutor_utils()->is_enrolled( $course_id, $user_id ) ) {
            return '<div class="qm-quiz-wrapper"><div class="qm-start-screen"><p>You must be enrolled in this course to take the quiz.</p></div></div>';
        }
        
        global $wpdb;
        
        $quiz = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$wpdb->prefix}quizmaker_quizzes WHERE quiz_id = %d", $quiz_id ) );
        if ( ! $quiz ) return '<p>Quiz not found.</p>';

        $attempts = $wpdb->get_results( $wpdb->prepare(
            "SELECT * FROM {$wpdb->prefix}quizmaker_user_attempts WHERE user_id = %d AND quiz_id = %d ORDER BY attempt_number DESC",
            $user_id, $quiz_id
        ));
        
        $attempt_count = count( $attempts );
        $has_passed = ! empty( $attempts ) && $attempts[0]->is_pass;

        // *** THIS IS THE NEW LOGIC TO PICK A SET ***
        
        // *** LOGIC TO PICK A SET ***
        
        // 1. Get all sets the user has already taken for this quiz
        $taken_sets = array();
        if ( ! empty( $attempts ) ) {
            foreach ( $attempts as $attempt ) {
                $taken_sets[] = (int) $attempt->set_number_taken;
            }
        }
        $taken_sets = array_unique( $taken_sets );

        // 2. Create a list of all defined sets (1 to num_sets)
        $num_defined_sets = (int) $quiz->num_sets;
        if ($num_defined_sets < 1) $num_defined_sets = 1;

        $all_sets = range( 1, $num_defined_sets );

        // 3. Find the sets that are still available
        $available_sets = array_diff( $all_sets, $taken_sets );

        $set_to_take = 1; // Default
        if ( ! empty( $available_sets ) ) {
            // 4. If there are fresh, untaken sets, shuffle and pick one
            $available_sets = array_values($available_sets); // Re-index array
            shuffle( $available_sets );
            $set_to_take = (int) $available_sets[0];
        } else {
            // 5. If user has taken all sets, we can cycle or random. 
            // Better UX: Cycle based on attempt count using modulo to be predictable?
            // Or just random. Random is standard.
            $set_to_take = rand( 1, $num_defined_sets );
        }
        
        // Fetch Questions for this Set
        // Respect "Questions per set" limit if set
        $limit_clause = "";
        $questions_per_set = (int) $quiz->num_questions; // "Questions per set" column
        if ($questions_per_set > 0) {
             $limit_clause = "LIMIT " . $questions_per_set;
        }

        $questions = $wpdb->get_results( $wpdb->prepare(
            "SELECT question_id, question_text, question_type, question_data, marks 
             FROM {$wpdb->prefix}quizmaker_questions 
             WHERE quiz_id = %d AND set_number = %d 
             ORDER BY RAND() 
             $limit_clause",
            $quiz_id, $set_to_take
        ));


        if ( empty( $questions ) ) {
            return '<p><b>Quiz Error:</b> No questions were found for this quiz (ID: ' . esc_attr($quiz_id) . '). Please add questions in the admin panel.</p>';
        }

        shuffle( $questions );

        // We must decode the JSON data (which is stored as TEXT)
        foreach ( $questions as $question ) {
            $question->question_data = json_decode( $question->question_data );
        }

        ob_start();
        ?>
        <div id="qm-quiz-container" class="qm-quiz-wrapper"
             data-quiz-id="<?php echo esc_attr( $quiz_id ); ?>"
             data-course-id="<?php echo esc_attr( $course_id ); ?>"
             data-lesson-id="<?php echo esc_attr( $lesson_id ); ?>"
             data-set-id="<?php echo esc_attr( $set_to_take ); ?>"
             data-attempt-num="<?php echo esc_attr( $attempt_count + 1 ); ?>"
             data-timer="<?php echo esc_attr( $quiz->quiz_timer_minutes ); ?>"
             data-quiz-name="<?php echo esc_attr( $quiz->quiz_name ); ?>"
             data-total-questions="<?php echo esc_attr( count( $questions ) ); ?>"
             data-passing-percent="<?php echo esc_attr( $quiz->passing_percentage ); ?>"
             data-max-attempts="<?php echo esc_attr( $quiz->max_attempts ); ?>"
             data-attempt-count="<?php echo esc_attr( $attempt_count ); ?>">
            
            <?php if ( $has_passed ) : ?>
                <div class="qm-results-card">
                    <h2 class="qm-pass">Congratulations!</h2>
                    <p>You have already passed this quiz.</p>
                </div>
            <?php elseif ( $attempt_count >= $quiz->max_attempts ) : ?>
                <div class="qm-results-card">
                    <h2 class="qm-fail">Attempts Exhausted</h2>
                    <p>You have used all your attempts for this quiz.</p>
                </div>
            <?php else : ?>
                <!-- The "Start Screen" will be built by JS -->
                <div id="qm-start-screen">
                    <div class="qm-loading">Loading Quiz...</div>
                </div>

                <!-- The "Quiz" part will be hidden initially -->
                <div id="qm-quiz-main" style="display: none;">
                    <div class="qm-quiz-header">
                        <div class="qm-quiz-title">
                            <?php echo esc_html( $quiz->quiz_name ); ?>
                        </div>
                        <div id="qm-timer-display" class="qm-quiz-timer">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71V3.5z"/><path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0z"/></svg>
                            <span>--:--</span>
                        </div>
                    </div>
                    
                    <div id="qm-question-wrapper">
                        <!-- Questions will be injected here by JS -->
                    </div>
                    
                    <div class="qm-quiz-footer">
                        <div class="qm-progress-wrapper" style="flex:1; margin-right: 1.5rem;">
                             <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                                <span id="qm-progress-text" class="qm-progress">Question 1 of <?php echo esc_attr( count( $questions ) ); ?></span>
                                <span id="qm-progress-percent" class="qm-progress">0%</span>
                             </div>
                             <div class="qm-progress-track">
                                <div id="qm-progress-bar" class="qm-progress-bar" style="width: 0%"></div>
                             </div>
                        </div>
                        <div style="flex-shrink:0;">
                            <button id="qm-next-btn" class="qm-btn qm-btn-sm">Next</button>
                            <button id="qm-submit-btn" class="qm-btn qm-btn-sm" style="display: none;">Submit Quiz</button>
                        </div>
                    </div>
                </div>

                <!-- The "Results" part will be hidden initially -->
                <div id="qm-results-screen" style="display: none;">
                    <!-- Results will be injected here by JS -->
                </div>

                <!-- Pass questions to JS -->
                <script type="application/json" id="qm-quiz-data">
                    <?php echo wp_json_encode( $questions ); ?>
                </script>
            <?php endif; ?>
        </div>
        <?php
        return ob_get_clean();
    }
}

