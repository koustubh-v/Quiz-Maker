<?php
// includes/class-quiz-maker-ajax.php
class Quiz_Maker_AJAX {
    public function __construct() {
        add_action( 'wp_ajax_submit_quiz_attempt', [ $this, 'submit_quiz_attempt' ] );
    }

    public function submit_quiz_attempt() {
        check_ajax_referer( 'quiz_maker_submit', 'nonce' );

        global $wpdb;
        $user_id = get_current_user_id();
        $quiz_id = intval( $_POST['quiz_id'] );
        $course_id = intval( $_POST['course_id'] );
        $lesson_id = intval( $_POST['lesson_id'] ); // NEW
        $set_id = intval( $_POST['set_id'] );
        $attempt_num = intval( $_POST['attempt_num'] );
        $time_taken = intval( $_POST['time_taken'] );
        $answers = is_array($_POST['answers']) ? stripslashes_deep( $_POST['answers'] ) : [];

        if ( ! $user_id || ! $quiz_id || ! $set_id ) {
            wp_send_json_error( [ 'message' => 'Invalid data.' ] );
        }

        $quiz = $wpdb->get_row( $wpdb->prepare( "SELECT passing_percentage, max_attempts FROM {$wpdb->prefix}quizmaker_quizzes WHERE quiz_id = %d", $quiz_id ) );
        if ( ! $quiz ) {
            wp_send_json_error( [ 'message' => 'Quiz not found.' ] );
        }

        $correct_answers_q = $wpdb->get_results( $wpdb->prepare(
            "SELECT question_id, question_data, marks, question_type FROM {$wpdb->prefix}quizmaker_questions WHERE quiz_id = %d AND set_number = %d",
            $quiz_id, $set_id
        ), OBJECT_K );

        $total_score = 0;
        $total_marks = 0;
        foreach ( $correct_answers_q as $q_id => $q_data ) {
            $total_marks += (int) $q_data->marks;
            
            $correct_data = json_decode( $q_data->question_data );
            $correct_answer = $correct_data->answer;
            
            $user_answer = null;
            if( isset( $answers[ $q_id ] ) ) {
                $user_answer = $answers[ $q_id ];
            }

            $is_correct = false;
            switch ( $q_data->question_type ) {
                case 'mcq':
                case 'tf':
                    $is_correct = strtolower( trim( $user_answer ) ) === strtolower( trim( $correct_answer ) );
                    break;
                case 'fill':
                    $possible_answers = array_map( 'trim', array_map( 'strtolower', explode( '|', $correct_answer ) ) );
                    $is_correct = in_array( strtolower( trim( $user_answer ) ), $possible_answers, true );
                    break;
            }

            if ( $is_correct ) {
                $total_score += (int) $q_data->marks;
            }
        }
        
        $percentage = ( $total_marks > 0 ) ? ( ( $total_score / $total_marks ) * 100 ) : 0;
        $is_pass = (float) $percentage >= (float) $quiz->passing_percentage;
        $lesson_completed = false; // NEW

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
            // NEW TRIGGER with lesson_id
            do_action( 'quiz_maker_lesson_passed', $user_id, $lesson_id, $course_id );
            $lesson_completed = true;
        }

        wp_send_json_success( [
            'score'            => $total_score,
            'total_marks'      => $total_marks,
            'percentage'       => round( $percentage, 2 ),
            'status'           => $is_pass ? 'pass' : 'fail',
            'can_retry'        => ! $is_pass && ( $attempt_num < $quiz->max_attempts ),
            'lesson_completed' => $lesson_completed, // NEW
        ] );
    }
}

