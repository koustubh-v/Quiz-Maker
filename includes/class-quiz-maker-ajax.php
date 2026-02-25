<?php
// includes/class-quiz-maker-ajax.php
class Quiz_Maker_AJAX {
    public function __construct() {
        add_action( 'wp_ajax_submit_quiz_attempt', [ $this, 'submit_quiz_attempt' ] );
        add_action( 'wp_ajax_nopriv_submit_quiz_attempt', [ $this, 'submit_quiz_attempt' ] ); // Should handle nopriv? Probably not as user needs ID. But just in case.
    }

    public function submit_quiz_attempt() {
        check_ajax_referer( 'quiz_maker_submit', 'nonce' );

        global $wpdb;
        $user_id = get_current_user_id();
        $quiz_id = intval( $_POST['quiz_id'] );
        $course_id = intval( $_POST['course_id'] );
        $lesson_id = intval( $_POST['lesson_id'] );
        $set_id = intval( $_POST['set_id'] );
        $attempt_num = intval( $_POST['attempt_num'] );
        $time_taken = intval( $_POST['time_taken'] );
        $answers = isset($_POST['answers']) ? (array) $_POST['answers'] : [];

        if ( ! $user_id || ! $quiz_id || ! $set_id ) {
            wp_send_json_error( [ 'message' => 'Invalid data. Please ensure you are logged in.' ] );
        }

        $quiz = $wpdb->get_row( $wpdb->prepare( "SELECT passing_percentage, max_attempts FROM {$wpdb->prefix}quizmaker_quizzes WHERE quiz_id = %d", $quiz_id ) );
        if ( ! $quiz ) {
            wp_send_json_error( [ 'message' => 'Quiz not found.' ] );
        }

        $shown_questions = isset($_POST['shown_questions']) ? array_map('intval', $_POST['shown_questions']) : [];

        if ( empty($shown_questions) ) {
             // Fallback to old behavior (all in set) if for some reason empty, 
             // but strictly this should be error or we just grade 0?
             // Let's use the strict Set behavior but this might cause the "139 marks" issue again if frontend didn't send IDs.
             // Better fallback: if empty, maybe user didn't see any questions?
             wp_send_json_error( [ 'message' => 'No questions were processed.' ] );
        }

        // Sanitize for SQL
        $ids_placeholder = implode(',', array_fill(0, count($shown_questions), '%d'));

        // Fetch ONLY the shown questions to calculate score and total marks
        // We still filter by quiz_id to ensure they belong to this quiz (security)
        $questions = $wpdb->get_results( $wpdb->prepare(
            "SELECT question_id, question_data, marks, question_type 
             FROM {$wpdb->prefix}quizmaker_questions 
             WHERE quiz_id = %d 
             AND question_id IN ($ids_placeholder)",
            array_merge( [ $quiz_id ], $shown_questions )
        ));

        $total_score = 0;
        $total_marks = 0;
        
        foreach ( $questions as $q ) {
            $q_id = $q->question_id;
            $total_marks += (int) $q->marks;
            
            $q_data = json_decode( $q->question_data, true ); // Assoc array
            
            $user_ans = isset( $answers[ $q_id ] ) ? $answers[ $q_id ] : null;
            $is_correct = false;

            // Debug log if needed using error_log(print_r($q_data, true));

            switch ( $q->question_type ) {
                case 'single_choice':
                case 'true_false':
                    // User sends the text of the selected option
                    if ( $user_ans && isset( $q_data['options'] ) ) {
                        foreach ( $q_data['options'] as $opt ) {
                            if ( isset($opt['isCorrect']) && $opt['isCorrect'] ) {
                                if ( trim($opt['text']) == trim($user_ans) ) {
                                    $is_correct = true;
                                }
                                break; 
                            }
                        }
                    }
                    break;

                case 'multiple_choice':
                    // User sends an array of selected texts
                    if ( $user_ans && is_array( $user_ans ) && isset( $q_data['options'] ) ) {
                        $correct_options = [];
                        foreach ( $q_data['options'] as $opt ) {
                            if ( isset($opt['isCorrect']) && $opt['isCorrect'] ) {
                                $correct_options[] = trim($opt['text']);
                            }
                        }
                        
                        // Check if user selected ALL correct options and NO incorrect ones
                        // Simple array diff
                        $user_clean = array_map('trim', $user_ans);
                        
                        // Sort to compare
                        sort($correct_options);
                        sort($user_clean);
                        
                        if ( $correct_options == $user_clean ) {
                            $is_correct = true;
                        }
                    }
                    break;

                case 'text':
                    if ( $user_ans && isset( $q_data['answer'] ) ) {
                        // Case insensitive match
                        if ( strtolower(trim($user_ans)) == strtolower(trim($q_data['answer'])) ) {
                            $is_correct = true;
                        }
                    }
                    break;
            }

            if ( $is_correct ) {
                $total_score += (int) $q->marks;
            }
        }
        
        $percentage = ( $total_marks > 0 ) ? ( ( $total_score / $total_marks ) * 100 ) : 0;
        $is_pass = (float) $percentage >= (float) $quiz->passing_percentage;
        $lesson_completed = false;

        $wpdb->insert(
            $wpdb->prefix . 'quizmaker_user_attempts',
            [
                'user_id'          => $user_id,
                'quiz_id'          => $quiz_id,
                'course_id'        => $course_id,
                'set_number_taken' => $set_id,
                'score'            => $total_score,
                'total_marks'      => $total_marks,
                'is_pass'          => $is_pass,
                'attempt_number'   => $attempt_num,
                'attempt_time'     => current_time( 'mysql' ),
                'time_taken_seconds' => $time_taken,
            ]
        );
        
        if ( $is_pass ) {
            if ( function_exists('tutor_utils') ) {
                 // Mark lesson as complete if function exists or trigger hook
                 // The hook 'quiz_maker_lesson_passed' lets other plugins handle it
            }
            do_action( 'quiz_maker_lesson_passed', $user_id, $lesson_id, $course_id );
            $lesson_completed = true;
        }

        wp_send_json_success( [
            'score'            => $total_score,
            'total_marks'      => $total_marks,
            'percentage'       => round( $percentage, 1 ),
            'status'           => $is_pass ? 'pass' : 'fail',
            'can_retry'        => ! $is_pass && ( $attempt_num < $quiz->max_attempts ),
            'lesson_completed' => $lesson_completed,
        ] );
    }
}

